const DTALK_BACKEND_URL = "https://hubs.local:3000";

export async function sendToDtalk(message) {
  try {
    const response = await fetch(`${DTALK_BACKEND_URL}/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message })
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("DTalk API Error:", error);
    throw error;
  }
}

export async function sendAudioToDtalk(audioText) {
  try {
    const response = await fetch(`${DTALK_BACKEND_URL}/sts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ audio: audioText })
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("DTalk Audio API Error:", error);
    throw error;
  }
}