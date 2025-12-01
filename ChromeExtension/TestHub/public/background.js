
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "open-testhub-panel",
    title: "TestHub 사이드 패널 열기",
    contexts: ["all"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "open-testhub-panel" && tab && tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
    chrome.storage.session.set({ hostTabId: tab.id });
  }
});

chrome.action.onClicked.addListener((tab) => {
  if (tab && tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
    chrome.storage.session.set({ hostTabId: tab.id });
  }
});
