import dotenv from "dotenv";
dotenv.config();

import fetch from "node-fetch";
import { z } from "zod";

// Create parser for validation
const parser = z.object({
  messages: z.array(
    z.object({
      text: z.string(),
      facialExpression: z.enum([
        "smile", "sad", "angry", "surprised", "funnyFace", "default"
      ]),
      animation: z.enum([
        "Idle", "TalkingOne", "TalkingTwo", "TalkingThree", "SadIdle", "Defeated",
        "Angry", "Surprised", "DismissingGesture", "ThoughtfulHeadShake"
      ]),
    })
  ),
});

class LocalLlamaChain {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.baseUrl = process.env.API_BASE_URL || 'https://research.zapaura.com/';
  }

  async generateResponse(question) {
    try {
      console.log(`Calling LLaMA API at: ${this.baseUrl}`);

      const response = await fetch(`${this.baseUrl}/api/secured-query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey
        },
        body: JSON.stringify({ question })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      let responseText = data.answer || '';

      // Clean up the response - remove extra whitespace and quotation marks
      responseText = responseText.trim();
      responseText = responseText.replace(/^"|"$/g, '');

      // Determine facial expression and animation based on response content
      let animation = "TalkingTwo"; // Default to medium animation
      let facialExpression = "default";

      // Simple sentiment detection for facial expressions
      const lowercaseText = responseText.toLowerCase();
      if (
        lowercaseText.includes("happy") ||
        lowercaseText.includes("great") ||
        lowercaseText.includes("wonderful") ||
        lowercaseText.includes("love") ||
        lowercaseText.includes("enjoy")
      ) {
        facialExpression = "smile";
      } else if (
        lowercaseText.includes("sad") ||
        lowercaseText.includes("sorry") ||
        lowercaseText.includes("unfortunate") ||
        lowercaseText.includes("regret")
      ) {
        facialExpression = "sad";
      } else if (
        lowercaseText.includes("angry") ||
        lowercaseText.includes("upset") ||
        lowercaseText.includes("frustrated")
      ) {
        facialExpression = "angry";
      }

      // Choose animation based on content length
      if (responseText.length < 50) {
        animation = "TalkingOne"; // Short response
      } else if (responseText.length > 100) {
        animation = "TalkingThree"; // Longer response
      }

      return {
        messages: [
          {
            text: responseText,
            facialExpression,
            animation,
          },
        ],
      };
    } catch (error) {
      console.error("Error calling LLaMA API:", error);
      return {
        messages: [
          {
            text: "I'm sorry, I couldn't process that request right now. Could you please try again?",
            facialExpression: "sad",
            animation: "Idle",
          },
        ],
      };
    }
  }
}

// Create chain interface matching original OpenAI chain
const openAIChain = {
  invoke: async ({ question }) => {
    const model = new LocalLlamaChain();
    const response = await model.generateResponse(question);
    // Validate response with zod parser
    return parser.parse(response);
  }
};

export { openAIChain, parser, LocalLlamaChain };