chrome.runtime.onInstalled.addListener(() => {
  console.log('[VM BG] Installed');
  chrome.storage.local.set({ volumes: {}, boosts: {} });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.get(['volumes', 'boosts'], ({ volumes = {}, boosts = {} }) => {
    delete volumes[tabId];
    delete boosts[tabId];
    chrome.storage.local.set({ volumes, boosts });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_TAB_ID') {
    sendResponse({ tabId: sender.tab?.id });
  }
  if (message.type === 'CONTENT_READY') {
    console.log('[VM BG] Content ready in tab', sender.tab?.id, 'url:', message.url);
  }
});
