console.log('[VM] Content script loaded');

// Basit ve garantili: element.volume kontrolü
let currentVolume = 100;

function applyVolume(vol) {
  currentVolume = vol;
  const els = document.querySelectorAll('audio, video');
  console.log('[VM] Applying volume', vol, 'to', els.length, 'elements');
  els.forEach(el => {
    try {
      el.volume = Math.min(vol / 100, 1);
      console.log('[VM] Set volume on element:', el.tagName, '->', el.volume);
    } catch (e) {
      console.log('[VM] Error setting volume:', e);
    }
  });
}

// AudioContext ile boost dene (YouTube'da çalışmaz ama denemekten zarar gelmez)
function tryAudioContextBoost(el, vol) {
  try {
    if (el._vmCtx) return;
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    src.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = Math.min(vol, 600) / 100;
    el._vmCtx = { ctx, gain };
    if (!el.paused && ctx.state === 'suspended') ctx.resume();
    el.addEventListener('play', () => { if (ctx.state === 'suspended') ctx.resume(); });
    console.log('[VM] AudioContext boost aktif');
  } catch (e) {
    console.log('[VM] AudioContext boost kullanılamıyor (beklenen):', e.message);
  }
}

// Mevcut elementleri ayarla
document.querySelectorAll('audio, video').forEach(el => tryAudioContextBoost(el, currentVolume));
applyVolume(currentVolume);

// Yeni elementleri izle
new MutationObserver(() => {
  document.querySelectorAll('audio, video').forEach(el => {
    if (!el._vmCtx) tryAudioContextBoost(el, currentVolume);
  });
  applyVolume(currentVolume);
}).observe(document.documentElement, { childList: true, subtree: true });

// Mesaj dinle
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log('[VM] Message received:', msg.type, msg.volume || msg.boost);
  if (msg.type === 'SET_VOLUME') {
    currentVolume = msg.volume;
    applyVolume(currentVolume);
    // Gain güncelle
    document.querySelectorAll('audio, video').forEach(el => {
      if (el._vmCtx) el._vmCtx.gain.gain.value = Math.min(currentVolume, 600) / 100;
    });
    sendResponse({ success: true });
  }
  if (msg.type === 'SET_BOOST') {
    sendResponse({ success: true });
  }
  return true;
});

// Sayfa yüklendi sinyali
chrome.runtime.sendMessage({ type: 'CONTENT_READY', url: location.href });
