const OPENAI_API_KEY = process.env.REACT_APP_OPENAI_API_KEY;
console.log("API Key loaded:", OPENAI_API_KEY ? "Yes" : "No");

export async function getChatGPTResponse(message) {
  const API_URL = "https://api.openai.com/v1/chat/completions";
  
  try {
    console.log("Sending message to OpenAI API:", message);
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "gpt-4",
        messages: [{ role: "user", content: message }],
        max_tokens: 500
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log("Received response from OpenAI API:", data);
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}