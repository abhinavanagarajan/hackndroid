// content_ui.js
const BUTTON_ID = "my-record-btn";

function addRecordButton() {
  // Check if button already exists
  if (document.getElementById(BUTTON_ID)) return;

  // Find the Google Meet bottom toolbar (this selector might change, inspect element to verify)
  // Usually it's a div with a specific class or role="button" parent
  const toolbar = document.querySelector('.f0WtFf') || document.querySelector('[jsname="EPhfEe"]'); 

  if (toolbar) {
    const btn = document.createElement("button");
    btn.id = BUTTON_ID;
    btn.innerText = "⏺ Record";
    btn.style.cssText = "background: red; color: white; border: none; padding: 10px; border-radius: 20px; cursor: pointer; font-weight: bold; margin-left: 10px;";
    
    btn.onclick = () => {
      // Send message to Background script to start recording
      chrome.runtime.sendMessage({ action: "START_RECORDING" });
      btn.innerText = "recording...";
      btn.disabled = true;
    };

    toolbar.appendChild(btn);
  }
}

// Run periodically to check if toolbar has loaded
setInterval(addRecordButton, 2000);