// background.js
let recordingTabId = null;

chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.action === "START_RECORDING") {
    const existingContexts = await chrome.runtime.getContexts({});
    const offscreenDocument = existingContexts.find(c => c.contextType === 'OFFSCREEN_DOCUMENT');

    // 1. Create offscreen document if it doesn't exist
    if (!offscreenDocument) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['USER_MEDIA'],
        justification: 'Recording meeting audio'
      });
    }

    // 2. Get the Stream ID from the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    recordingTabId = tab.id;
    
    const streamId = await chrome.tabCapture.getMediaStreamId({
      targetTabId: tab.id
    });

    // 3. Send Stream ID to offscreen document to start recording
    chrome.runtime.sendMessage({
      type: 'START_RECORDING_OFFSCREEN',
      target: 'offscreen',
      data: streamId
    });

  } else if (message.action === "STOP_RECORDING") {
    // Tell offscreen to stop
    chrome.runtime.sendMessage({
      type: 'STOP_RECORDING_OFFSCREEN',
      target: 'offscreen'
    });
  }
});