let currentTabId = null;

document.addEventListener('DOMContentLoaded', async () => {
  console.log('[VM Popup] Opened');
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) { console.log('[VM Popup] No active tab'); return; }
  currentTabId = tabs[0].id;
  console.log('[VM Popup] Tab:', currentTabId, tabs[0].title);

  await loadVolume();
  await loadAudioTabs();

  document.getElementById('volume-slider').addEventListener('input', onVolumeChange);
  document.getElementById('reset-btn').addEventListener('click', resetVolume);
  document.getElementById('preset-default').addEventListener('click', () => setPreset('default'));
  document.getElementById('preset-voice').addEventListener('click', () => setPreset('voice'));
  document.getElementById('preset-bass').addEventListener('click', () => setPreset('bass'));
});

async function loadVolume() {
  const { volumes = {} } = await chrome.storage.local.get('volumes');
  const vol = volumes[currentTabId] ?? 100;
  console.log('[VM Popup] Loaded volume:', vol);
  document.getElementById('volume-slider').value = vol;
  updateVolumeDisplay(vol);
}

async function loadAudioTabs() {
  const tabs = await chrome.tabs.query({ audible: true });
  const container = document.getElementById('audio-tabs');
  const { volumes = {} } = await chrome.storage.local.get('volumes');

  if (!tabs.length) {
    container.innerHTML = '<div class="tab-item" style="color:#666;">Ses çalan sekme yok</div>';
    return;
  }

  container.innerHTML = tabs.map(t => {
    const vol = volumes[t.id] ?? 100;
    return `<div class="tab-item ${t.id === currentTabId ? 'active-tab' : ''}" data-tab-id="${t.id}">
      <span class="tab-item-name">${t.title || 'Sekme'}</span>
      <span class="tab-item-volume">${vol}%</span>
    </div>`;
  }).join('');

  container.querySelectorAll('.tab-item').forEach(el => {
    el.addEventListener('click', async () => {
      await chrome.tabs.update(parseInt(el.dataset.tabId), { active: true });
      window.close();
    });
  });
}

function onVolumeChange(e) {
  const vol = parseInt(e.target.value);
  updateVolumeDisplay(vol);
  console.log('[VM Popup] Slider changed to', vol);
  chrome.tabs.sendMessage(currentTabId, { type: 'SET_VOLUME', volume: vol })
    .then(() => console.log('[VM Popup] Message sent OK'))
    .catch(e => console.log('[VM Popup] Send failed:', e.message));

  chrome.storage.local.get('volumes', ({ volumes = {} }) => {
    volumes[currentTabId] = vol;
    chrome.storage.local.set({ volumes });
  });
}

function updateVolumeDisplay(vol) {
  document.getElementById('volume-percent').textContent = vol + '%';
  const pct = (vol / 600) * 100;
  document.getElementById('volume-slider').style.background =
    `linear-gradient(to right, #4fc3f7 ${pct}%, #333 ${pct}%)`;
}

async function setPreset(type) {
  document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));

  if (type === 'default') {
    document.getElementById('preset-default').classList.add('active');
    const vol = 100;
    document.getElementById('volume-slider').value = vol;
    updateVolumeDisplay(vol);
    await sendVolume(vol);
    await sendBoost('default');
  } else if (type === 'voice') {
    document.getElementById('preset-voice').classList.add('active');
    const vol = 200;
    document.getElementById('volume-slider').value = vol;
    updateVolumeDisplay(vol);
    await sendVolume(vol);
    await sendBoost('voice');
  } else if (type === 'bass') {
    document.getElementById('preset-bass').classList.add('active');
    const vol = 200;
    document.getElementById('volume-slider').value = vol;
    updateVolumeDisplay(vol);
    await sendVolume(vol);
    await sendBoost('bass');
  }
}

async function sendVolume(vol) {
  const { volumes = {} } = await chrome.storage.local.get('volumes');
  volumes[currentTabId] = vol;
  await chrome.storage.local.set({ volumes });
  chrome.tabs.sendMessage(currentTabId, { type: 'SET_VOLUME', volume: vol }).catch(e => {});
}

async function sendBoost(boost) {
  const { boosts = {} } = await chrome.storage.local.get('boosts');
  boosts[currentTabId] = boost;
  await chrome.storage.local.set({ boosts });
  chrome.tabs.sendMessage(currentTabId, { type: 'SET_BOOST', boost }).catch(e => {});
}

async function resetVolume() {
  const { volumes = {} } = await chrome.storage.local.get('volumes');
  delete volumes[currentTabId];
  await chrome.storage.local.set({ volumes });

  document.getElementById('volume-slider').value = 100;
  updateVolumeDisplay(100);
  await sendVolume(100);

  document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('preset-default').classList.add('active');
}
