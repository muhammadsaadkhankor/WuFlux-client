import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from 'fs/promises';
import { openAIChain, parser } from "./modules/openAI.mjs";
import { lipSync } from "./modules/lip-sync.mjs";
import { sendDefaultMessages, defaultResponse } from "./modules/defaultMessages.mjs";
import { convertAudioToText } from "./modules/whisper.mjs";
import { voice } from "./modules/elevenLabs.mjs";

dotenv.config();

const elevenLabsApiKey = process.env.ELEVEN_LABS_API_KEY;
const app = express();
app.use(express.json({ limit: '50mb' }));

app.use(cors({
  origin: ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.options('*', cors());
const port = process.env.PORT || 3000;

// CRITICAL FIX: Proper lipsync formatting for Mozilla Hubs
const formatLipsyncForHubs = (message) => {
  console.log("Original lipsync data:", message.lipsync);
  
  if (!message.lipsync) {
    console.warn("No lipsync data found for message:", message.text?.substring(0, 50));
    return {
      ...message,
      lipsync: { mouthCues: [] }
    };
  }

  let formattedLipsync;
  
  // Handle Rhubarb format (which is what your backend generates)
  if (message.lipsync.mouthCues && Array.isArray(message.lipsync.mouthCues)) {
    // Rhubarb format: convert letter codes to proper viseme names
    const rhubarbToViseme = {
      'A': 'aa',    // Ah sound
      'B': 'PP',    // P, B, M sounds  
      'C': 'I',     // Ih sound
      'D': 'aa',    // Ah sound (alternate)
      'E': 'O',     // Oh sound
      'F': 'U',     // Oo sound
      'G': 'FF',    // F, V sounds
      'H': 'TH',    // Th sound
      'X': 'sil'    // Silence
    };

    formattedLipsync = {
      mouthCues: message.lipsync.mouthCues.map(cue => {
        const viseme = rhubarbToViseme[cue.value] || 'sil';
        return {
          start: parseFloat(cue.start),
          end: parseFloat(cue.end),
          value: viseme
        };
      }).filter(cue => !isNaN(cue.start) && !isNaN(cue.end))
    };
  } else if (Array.isArray(message.lipsync)) {
    formattedLipsync = {
      mouthCues: message.lipsync.map(cue => ({
        start: parseFloat(cue.start || cue.time || 0),
        end: parseFloat(cue.end || (parseFloat(cue.start || 0) + 0.1)),
        value: String(cue.value || cue.viseme || 'sil')
      }))
    };
  } else {
    console.warn("Unknown lipsync format:", message.lipsync);
    formattedLipsync = { mouthCues: [] };
  }

  formattedLipsync.mouthCues = formattedLipsync.mouthCues
    .filter(cue => !isNaN(cue.start) && !isNaN(cue.end) && cue.value)
    .sort((a, b) => a.start - b.start);

  console.log(`Formatted ${formattedLipsync.mouthCues.length} mouth cues for: "${message.text?.substring(0, 30)}..."`);
  
  return {
    ...message,
    lipsync: formattedLipsync
  };
};

// Enhanced emotion detection
const determineEmotion = (text) => {
  const textLower = text.toLowerCase();
  
  if (textLower.includes('sad') || textLower.includes('sorry') || 
      textLower.includes('regret') || textLower.includes('disappointed')) {
    return {
      animation: 'SadIdle',
      facialExpression: 'sad'
    };
  } else if (textLower.includes('happy') || textLower.includes('great') || 
             textLower.includes('excellent') || textLower.includes('excited')) {
    return {
      animation: 'HappyIdle', 
      facialExpression: 'smile'
    };
  } else if (textLower.includes('surprised') || textLower.includes('wow') || 
             textLower.includes('amazing')) {
    return {
      animation: 'Surprised',
      facialExpression: 'surprised'
    };
  } else if (textLower.includes('angry') || textLower.includes('upset') || 
             textLower.includes('frustrat')) {
    return {
      animation: 'Angry',
      facialExpression: 'angry'
    };
  } else if (textLower.includes('think') || textLower.includes('consider')) {
    return {
      animation: 'ThoughtfulHeadShake',
      facialExpression: 'default'
    };
  } else {
    const talkingAnimations = ['TalkingOne', 'TalkingTwo', 'TalkingThree'];
    const randomIndex = Math.floor(Math.random() * talkingAnimations.length);
    return {
      animation: talkingAnimations[randomIndex],
      facialExpression: 'default'
    };
  }
};

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
});

// Settings endpoints (keep existing)
app.get("/settings", async (req, res) => {
  try {
    const settings = {
      openaiModel: process.env.OPENAI_MODEL,
      openaiApiKey: process.env.OPENAI_API_KEY,
      elevenLabsApiKey: process.env.ELEVEN_LABS_API_KEY,
      elevenLabsVoiceId: process.env.ELEVEN_LABS_VOICE_ID,
      elevenLabsModelId: process.env.ELEVEN_LABS_MODEL_ID
    };
    res.status(200).json(settings);
  } catch (error) {
    console.error('Error getting settings:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

app.post("/settings", async (req, res) => {
  try {
    const newSettings = req.body;
    
    let currentEnv = {};
    try {
      const envContent = await fs.readFile('.env', 'utf-8');
      envContent.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) {
          currentEnv[key.trim()] = value.trim();
        }
      });
    } catch (error) {
      console.log('No existing .env file found');
    }

    const envContent = `# OPENAI
OPENAI_MODEL=${newSettings.openaiModel || currentEnv.OPENAI_MODEL || 'gpt-4'}
OPENAI_API_KEY=${newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY || ''}

# Elevenlabs
ELEVEN_LABS_API_KEY=${newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY || ''}
ELEVEN_LABS_VOICE_ID=${newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID || ''}
ELEVEN_LABS_MODEL_ID=${newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID || 'eleven_multilingual_v1'}
`;

    await fs.writeFile('.env', envContent);

    process.env.OPENAI_MODEL = newSettings.openaiModel || currentEnv.OPENAI_MODEL;
    process.env.OPENAI_API_KEY = newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY;
    process.env.ELEVEN_LABS_API_KEY = newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY;
    process.env.ELEVEN_LABS_VOICE_ID = newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID;
    process.env.ELEVEN_LABS_MODEL_ID = newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID;

    res.status(200).json({ 
      message: 'Settings updated successfully',
      settings: {
        openaiModel: process.env.OPENAI_MODEL,
        openaiApiKey: process.env.OPENAI_API_KEY,
        elevenLabsApiKey: process.env.ELEVEN_LABS_API_KEY,
        elevenLabsVoiceId: process.env.ELEVEN_LABS_VOICE_ID,
        elevenLabsModelId: process.env.ELEVEN_LABS_MODEL_ID
      }
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

app.get("/voices", async (req, res) => {
  try {
    res.send(await voice.getVoices(elevenLabsApiKey));
  } catch (error) {
    console.error('Error getting voices:', error);
    res.status(500).json({ error: 'Failed to get voices' });
  }
});

// MAIN TTS ENDPOINT - COMPLETELY FIXED
// ... keep all existing imports and middleware code ...

app.post("/tts", async (req, res) => {
  try {
    const userMessage = req.body.message;
    console.log("=== TTS REQUEST ===");
    console.log("User message:", userMessage?.substring(0, 100));
    
    // Get AI response
    const response = await openAIChain.invoke({
      question: userMessage
    });
    
    // Ensure we have an array of messages
    let messagesToProcess = [];
    if (response && response.messages) {
      messagesToProcess = response.messages;
    } else if (Array.isArray(response)) {
      messagesToProcess = response;
    } else {
      messagesToProcess = [{
        text: "I apologize, but I encountered an error. Could you please try again?",
        facialExpression: "sad",
        animation: "SadIdle"
      }];
    }
    
    console.log(`Processing ${messagesToProcess.length} messages`);
    
    // CRITICAL: Process through lipSync to generate audio and lipsync data
    const processedMessages = await lipSync(messagesToProcess);
    console.log("LipSync processing completed");
    
    // Format messages for Mozilla Hubs
    const formattedResponse = {
      messages: processedMessages.map((msg, index) => {
        console.log(`\n--- Message ${index + 1} ---`);
        console.log("Text:", msg.text?.substring(0, 50) + "...");
        
        const formattedMsg = formatLipsyncForHubs(msg);
        const emotion = determineEmotion(msg.text);
        
        return {
          text: formattedMsg.text,
          audio: formattedMsg.audio,
          animation: formattedMsg.animation || emotion.animation,
          facialExpression: formattedMsg.facialExpression || emotion.facialExpression,
          lipsync: formattedMsg.lipsync
        };
      })
    };

    console.log("\n=== SENDING AI RESPONSE ===");
    console.log(`Total messages: ${formattedResponse.messages.length}`);
    
    return res.send(formattedResponse);
    
  } catch (error) {
    console.error("TTS Error:", error);
    const errorResponse = [{
      text: "I apologize, but I encountered an error. Could you please try again?",
      animation: "SadIdle",
      facialExpression: "sad",
      lipsync: { mouthCues: [] }
    }];
    
    try {
      const processedError = await lipSync(errorResponse);
      const formattedError = processedError.map(formatLipsyncForHubs);
      return res.send({ messages: formattedError });
    } catch (e) {
      console.error('Error processing error response:', e);
      return res.status(500).send({ 
        messages: [{
          text: "I apologize, but I encountered an error. Could you please try again?",
          facialExpression: "sad",
          animation: "SadIdle",
          lipsync: { mouthCues: [] }
        }]
      });
    }
  }
});

// STS endpoint with same fixes
app.post("/sts", async (req, res) => {
  try {
    const base64Audio = req.body.audio;
    const audioData = Buffer.from(base64Audio, "base64");
    const userMessage = await convertAudioToText({ audioData });
    
    console.log("=== STS REQUEST ===");
    console.log("Transcribed:", userMessage?.substring(0, 100));
    
    let response;
    try {
      response = await openAIChain.invoke({
        question: userMessage
      });
    } catch (error) {
      console.error("LLM error:", error);
      response = { messages: defaultResponse };
    }
    
    let messagesToProcess = [];
    
    if (response && response.messages) {
      messagesToProcess = response.messages;
    } else if (Array.isArray(response)) {
      messagesToProcess = response;
    } else {
      messagesToProcess = defaultResponse;
    }
    
    const processedMessages = await lipSync(messagesToProcess);
    
    const formattedResponse = {
      messages: processedMessages.map(msg => {
        const formattedMsg = formatLipsyncForHubs(msg);
        const emotion = determineEmotion(msg.text);
        
        return {
          text: formattedMsg.text,
          audio: formattedMsg.audio,
          animation: formattedMsg.animation || emotion.animation,
          facialExpression: formattedMsg.facialExpression || emotion.facialExpression,
          lipsync: formattedMsg.lipsync
        };
      })
    };

    console.log("=== SENDING STS RESPONSE ===");
    res.send(formattedResponse);
  } catch (error) {
    console.error('STS Error:', error);
    res.status(500).json({ 
      error: 'Failed to process speech to text',
      messages: [{
        text: "Failed to process audio. Please try again.",
        animation: "SadIdle",
        facialExpression: "sad",
        lipsync: { mouthCues: [] }
      }]
    });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal server error',
    details: err.message 
  });
});

app.listen(port, () => {
  console.log(`Jack is listening on port ${port}`);
  console.log('CORS enabled for:', ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000']);
});