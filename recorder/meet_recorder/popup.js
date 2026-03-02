document.getElementById('start').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: "START_RECORDING" });
  document.getElementById('status').innerText = "Recording...";
});

document.getElementById('stop').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: "STOP_RECORDING" });
  document.getElementById('status').innerText = "Processing...";
});