// offscreen.js
let mediaRecorder;
let audioChunks = [];

chrome.runtime.onMessage.addListener(async (message) => {
  if (message.target !== 'offscreen') return;

  if (message.type === 'START_RECORDING_OFFSCREEN') {
    startRecording(message.data);
  } else if (message.type === 'STOP_RECORDING_OFFSCREEN') {
    stopRecording();
  }
});

async function startRecording(streamId) {
  try {
    // 1. Capture the audio using the Stream ID
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      },
      video: false
    });

    // 2. Play audio through speakers (otherwise tab goes silent!)
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(audioContext.destination);

    // 3. Start Recorder
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) audioChunks.push(event.data);
    };

    mediaRecorder.onstop = uploadAudio;
    mediaRecorder.start();
    console.log("Recording started...");

  } catch (err) {
    console.error("Error starting recording:", err);
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
    // Close offscreen doc to save resources (optional, but good for cleanup)
    setTimeout(() => window.close(), 1000); 
  }
}

async function uploadAudio() {
  const blob = new Blob(audioChunks, { type: 'audio/wav' });
  const formData = new FormData();
  formData.append("file", blob, "meeting.wav");

  console.log("Uploading to backend...");
  
  try {
    // CHANGE THIS URL TO YOUR BACKEND
    const response = await fetch("http://localhost:8000/upload", {
      method: "POST",
      body: formData
    });
    console.log("Upload success:", await response.json());
  } catch (err) {
    console.error("Upload failed:", err);
  }
}