// import cors from "cors";
// import dotenv from "dotenv";
// import express from "express";
// import fs from 'fs/promises';
// import { openAIChain, parser } from "./modules/openAI.mjs";
// import { lipSync } from "./modules/lip-sync.mjs";
// import { sendDefaultMessages, defaultResponse } from "./modules/defaultMessages.mjs";
// import { convertAudioToText } from "./modules/whisper.mjs";
// import { initializeElevenLabs } from "./modules/elevenLabs.mjs";


// // Add this function after imports
// const determineEmotion = (text) => {
//   const textLower = text.toLowerCase();
  
//   // Check for emotional triggers in strict order
//   if (textLower.includes('sad') || 
//       textLower.includes('sorry') || 
//       textLower.includes('fail') || 
//       textLower.includes('regret') || 
//       textLower.includes('unfortunate')) {
//     return {
//       animation: 'SadIdle',
//       facialExpression: 'sad'
//     };
//   } else if (textLower.includes('happy') || 
//              textLower.includes('great') || 
//              textLower.includes('excellent') || 
//              textLower.includes('perfect') ||
//              textLower.includes('success')) {
//     return {
//       animation: 'HappyIdle',
//       facialExpression: 'smile'
//     };
//   } else if (textLower.includes('surprised') || 
//              textLower.includes('wow') || 
//              textLower.includes('amazing')) {
//     return {
//       animation: 'Surprised',
//       facialExpression: 'surprised'
//     };
//   }

//   return {
//     animation: 'TalkingOne',
//     facialExpression: 'default'
//   };
// };


// dotenv.config();

// const app = express();
// app.use(express.json({ limit: '50mb' }));

// // Updated CORS configuration
// app.use(cors({
//   origin: ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000'],
//   methods: ['GET', 'POST', 'OPTIONS'],
//   credentials: true,
//   allowedHeaders: ['Content-Type', 'Authorization']
// }));

// // Add preflight handler for OPTIONS requests
// app.options('*', cors());

// const port = process.env.PORT || 3000;

// // Add CORS headers middleware
// app.use((req, res, next) => {
//   res.header('Access-Control-Allow-Origin', 'https://hubs.local:8080');
//   res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
//   res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
//   res.header('Access-Control-Allow-Credentials', 'true');
//   next();
// });

// // Get current settings
// app.get("/settings", async (req, res) => {
//   try {
//     const settings = {
//       openaiModel: process.env.OPENAI_MODEL,
//       openaiApiKey: process.env.OPENAI_API_KEY,
//       elevenLabsApiKey: process.env.ELEVEN_LABS_API_KEY,
//       elevenLabsVoiceId: process.env.ELEVEN_LABS_VOICE_ID,
//       elevenLabsModelId: process.env.ELEVEN_LABS_MODEL_ID
//     };
//     res.status(200).json(settings);
//   } catch (error) {
//     console.error('Error getting settings:', error);
//     res.status(500).json({ error: 'Failed to get settings' });
//   }
// });

// // Update settings
// app.post("/settings", async (req, res) => {
//   try {
//     const newSettings = req.body;
    
//     // Read current .env file content
//     let currentEnv = {};
//     try {
//       const envContent = await fs.readFile('.env', 'utf-8');
//       envContent.split('\n').forEach(line => {
//         const [key, value] = line.split('=');
//         if (key && value) {
//           currentEnv[key.trim()] = value.trim();
//         }
//       });
//     } catch (error) {
//       console.log('No existing .env file found');
//     }

//     // Update only provided values
//     const envContent = `# OPENAI
// OPENAI_MODEL=${newSettings.openaiModel || currentEnv.OPENAI_MODEL || 'gpt-4'}
// OPENAI_API_KEY=${newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY || ''}

// # Elevenlabs
// ELEVEN_LABS_API_KEY=${newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY || ''}
// ELEVEN_LABS_VOICE_ID=${newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID || ''}
// ELEVEN_LABS_MODEL_ID=${newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID || 'eleven_multilingual_v1'}
// `;

//     // Write to .env file
//     await fs.writeFile('.env', envContent);

//     // Update process.env variables
//     process.env.OPENAI_MODEL = newSettings.openaiModel || currentEnv.OPENAI_MODEL;
//     process.env.OPENAI_API_KEY = newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY;
//     process.env.ELEVEN_LABS_API_KEY = newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY;
//     process.env.ELEVEN_LABS_VOICE_ID = newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID;
//     process.env.ELEVEN_LABS_MODEL_ID = newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID;

//     // Reinitialize services
//     await initializeElevenLabs();

//     res.status(200).json({ 
//       message: 'Settings updated successfully',
//       settings: {
//         openaiModel: process.env.OPENAI_MODEL,
//         openaiApiKey: process.env.OPENAI_API_KEY,
//         elevenLabsApiKey: process.env.ELEVEN_LABS_API_KEY,
//         elevenLabsVoiceId: process.env.ELEVEN_LABS_VOICE_ID,
//         elevenLabsModelId: process.env.ELEVEN_LABS_MODEL_ID
//       }
//     });
//   } catch (error) {
//     console.error('Error updating settings:', error);
//     res.status(500).json({ error: 'Failed to update settings' });
//   }
// });

// // Text to Speech endpoint
// // Text to Speech endpoint
// app.post("/tts", async (req, res) => {
//   try {
//     const userMessage = req.body.message;
//     const defaultMessages = await sendDefaultMessages({ userMessage });
    
//     if (defaultMessages) {
//       console.log("Sending default messages:", defaultMessages.map(m => `${m.text} (${m.animation}, ${m.facialExpression})`));
//       return res.send({ messages: defaultMessages });
//     }
    
//     const openAIResponse = await openAIChain.invoke({
//       question: userMessage,
//       format_instructions: parser.getFormatInstructions(),
//     });

//     if (!openAIResponse || !openAIResponse.messages || !Array.isArray(openAIResponse.messages)) {
//       throw new Error('Invalid response format from OpenAI');
//     }

//     const processedMessages = await lipSync({ messages: openAIResponse.messages });
    
//     const formattedResponse = {
//       messages: processedMessages.map(msg => {
//         const emotion = determineEmotion(msg.text);
//         return {
//           text: msg.text,
//           audio: msg.audio,
//           // Use detected emotion or provided animation
//           animation: msg.animation || emotion.animation,
//           facialExpression: msg.facialExpression || emotion.expression,
//           lipsync: msg.lipsync || []
//         };
//       })
//     };

//     return res.send(formattedResponse);
//   } catch (error) {
//     console.error('Error:', error);
//     const errorResponse = [{
//       text: "I'm sorry, there seems to be an error. Could you please try again?",
//       animation: "SadIdle",  // Explicitly use SadIdle
//       facialExpression: "sad"
//     }];
    
//     try {
//       const processedError = await lipSync({ messages: errorResponse });
//       return res.send({ messages: processedError });
//     } catch (e) {
//       return res.status(500).send({ error: 'Failed to process response' });
//     }
//   }
// });


// // Speech to Text endpoint
// app.post("/sts", async (req, res) => {
//   try {
//     const base64Audio = req.body.audio;
//     const audioData = Buffer.from(base64Audio, "base64");
//     const userMessage = await convertAudioToText({ audioData });
    
//     let openAImessages;
//     try {
//       openAImessages = await openAIChain.invoke({
//         question: userMessage,
//         format_instructions: parser.getFormatInstructions(),
//       });
//     } catch (error) {
//       openAImessages = { messages: defaultResponse };
//     }

//     const processedMessages = await lipSync({ messages: openAImessages.messages });
    
//     // Format for Mozilla Hubs chat menu
//     const formattedResponse = {
//       messages: processedMessages.map(msg => {
//         const emotion = determineEmotion(msg.text);
//         return {
//           text: msg.text,
//           audio: msg.audio,
//           animation: msg.animation || emotion.animation,
//           facialExpression: msg.facialExpression || emotion.expression,
//           lipsync: msg.lipsync
//         };
//       })
//     };

//     res.send(formattedResponse);
//   } catch (error) {
//     console.error('Error in STS:', error);
//     res.status(500).json({ 
//       error: 'Failed to process speech to text',
//       messages: [{
//         text: "Failed to process audio. Please try again.",
//         animation: "Idle",
//         facialExpression: "sad"
//       }]
//     });
//   }
// });

// // Error handler
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).json({ 
//     error: 'Internal server error',
//     details: err.message 
//   });
// });

// app.listen(port, () => {
//   console.log(`DTalk backend is running on port ${port}`);
//   console.log('CORS enabled for:', ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000']);
// });

import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from 'fs/promises';
import { openAIChain, parser } from "./modules/openAI.mjs";
import { lipSync } from "./modules/lip-sync.mjs";
import { sendDefaultMessages, defaultResponse } from "./modules/defaultMessages.mjs";
import { convertAudioToText } from "./modules/whisper.mjs";
import { initializeElevenLabs } from "./modules/elevenLabs.mjs";

// Improved emotion detection for varied animations
const determineEmotion = (text) => {
  const textLower = text.toLowerCase();
  
  // Expanded emotion detection patterns
  if (textLower.includes('sad') || 
      textLower.includes('sorry') || 
      textLower.includes('fail') || 
      textLower.includes('regret') || 
      textLower.includes('unfortunate') ||
      textLower.includes('disappointed')) {
    return {
      animation: 'SadIdle',
      facialExpression: 'sad',
      persistEmotion: true
    };
  } else if (textLower.includes('happy') || 
             textLower.includes('great') || 
             textLower.includes('excellent') || 
             textLower.includes('perfect') ||
             textLower.includes('success') ||
             textLower.includes('congratulations') ||
             textLower.includes('excited')) {
    return {
      animation: 'HappyIdle',
      facialExpression: 'smile'
    };
  } else if (textLower.includes('surprised') || 
             textLower.includes('wow') || 
             textLower.includes('amazing') ||
             textLower.includes('unexpected') ||
             textLower.includes('astonished')) {
    return {
      animation: 'Surprised',
      facialExpression: 'surprised'
    };
  } else if (textLower.includes('angry') ||
             textLower.includes('upset') ||
             textLower.includes('frustrat') ||
             textLower.includes('mad') ||
             textLower.includes('annoyed')) {
    return {
      animation: 'Angry',
      facialExpression: 'angry'
    };
  } else if (textLower.includes('think') ||
             textLower.includes('ponder') ||
             textLower.includes('consider') ||
             textLower.includes('reflect')) {
    return {
      animation: 'ThoughtfulHeadShake',
      facialExpression: 'default'
    };
  } else if (textLower.includes('dismiss') ||
             textLower.includes('disagree') ||
             textLower.includes('no') ||
             textLower.includes('incorrect') ||
             textLower.includes('wrong')) {
    return {
      animation: 'DismissingGesture',
      facialExpression: 'default'
    };
  } else {
    // Select a random talking animation for variety
    const talkingAnimations = ['TalkingOne', 'TalkingTwo', 'TalkingThree'];
    const randomIndex = Math.floor(Math.random() * talkingAnimations.length);
    return {
      animation: talkingAnimations[randomIndex],
      facialExpression: 'default'
    };
  }
};

dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));

// Updated CORS configuration
app.use(cors({
  origin: ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Add preflight handler for OPTIONS requests
app.options('*', cors());

const port = process.env.PORT || 3000;

// Add CORS headers middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'https://hubs.local:8080');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
});

// Get current settings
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

// Update settings
app.post("/settings", async (req, res) => {
  try {
    const newSettings = req.body;
    
    // Read current .env file content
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

    // Update only provided values
    const envContent = `# OPENAI
OPENAI_MODEL=${newSettings.openaiModel || currentEnv.OPENAI_MODEL || 'gpt-4'}
OPENAI_API_KEY=${newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY || ''}

# Elevenlabs
ELEVEN_LABS_API_KEY=${newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY || ''}
ELEVEN_LABS_VOICE_ID=${newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID || ''}
ELEVEN_LABS_MODEL_ID=${newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID || 'eleven_multilingual_v1'}
`;

    // Write to .env file
    await fs.writeFile('.env', envContent);

    // Update process.env variables
    process.env.OPENAI_MODEL = newSettings.openaiModel || currentEnv.OPENAI_MODEL;
    process.env.OPENAI_API_KEY = newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY;
    process.env.ELEVEN_LABS_API_KEY = newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY;
    process.env.ELEVEN_LABS_VOICE_ID = newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID;
    process.env.ELEVEN_LABS_MODEL_ID = newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID;

    // Reinitialize services
    await initializeElevenLabs();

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

// Text to Speech endpoint with improved animation handling
app.post("/tts", async (req, res) => {
  try {
    const userMessage = req.body.message;
    const defaultMessages = await sendDefaultMessages({ userMessage });
    
    if (defaultMessages) {
      console.log("Sending default messages:", defaultMessages.map(m => `${m.text} (${m.animation}, ${m.facialExpression})`));
      return res.send({ messages: defaultMessages });
    }
    
    const openAIResponse = await openAIChain.invoke({
      question: userMessage,
      format_instructions: parser.getFormatInstructions(),
    });

    if (!openAIResponse || !openAIResponse.messages || !Array.isArray(openAIResponse.messages)) {
      throw new Error('Invalid response format from OpenAI');
    }

    const processedMessages = await lipSync({ messages: openAIResponse.messages });
    
    // Process each message for varied animations
    const formattedResponse = {
      messages: processedMessages.map(msg => {
        // Determine emotion and appropriate animation
        const emotion = determineEmotion(msg.text);
        
        // If message is longer than 30 words, use a variety of talking animations
        let animation = emotion.animation;
        if (msg.text.split(' ').length > 30 && !animation.includes('Idle') && 
            !['Surprised', 'DismissingGesture', 'ThoughtfulHeadShake'].includes(animation)) {
          // Flag for client to vary animations during longer messages
          animation = emotion.animation;
        }
        
        return {
          text: msg.text,
          audio: msg.audio,
          animation: msg.animation || animation,
          facialExpression: msg.facialExpression || emotion.facialExpression,
          lipsync: msg.lipsync || [],
          useVariedAnimations: msg.text.split(' ').length > 30
        };
      })
    };

    return res.send(formattedResponse);
  } catch (error) {
    console.error('Error:', error);
    const errorResponse = [{
      text: "I'm sorry, there seems to be an error. Could you please try again?",
      animation: "SadIdle",  // Explicitly use SadIdle
      facialExpression: "sad"
    }];
    
    try {
      const processedError = await lipSync({ messages: errorResponse });
      return res.send({ messages: processedError });
    } catch (e) {
      return res.status(500).send({ error: 'Failed to process response' });
    }
  }
});

// Speech to Text endpoint with improved animation handling
app.post("/sts", async (req, res) => {
  try {
    const base64Audio = req.body.audio;
    const audioData = Buffer.from(base64Audio, "base64");
    const userMessage = await convertAudioToText({ audioData });
    
    let openAImessages;
    try {
      openAImessages = await openAIChain.invoke({
        question: userMessage,
        format_instructions: parser.getFormatInstructions(),
      });
    } catch (error) {
      openAImessages = { messages: defaultResponse };
    }

    const processedMessages = await lipSync({ messages: openAImessages.messages });
    
    // Format for Mozilla Hubs chat menu with improved animation handling
    const formattedResponse = {
      messages: processedMessages.map(msg => {
        // Determine emotion and appropriate animation
        const emotion = determineEmotion(msg.text);
        
        // If message is longer than 30 words, use a variety of talking animations
        let animation = emotion.animation;
        if (msg.text.split(' ').length > 30 && !animation.includes('Idle') && 
            !['Surprised', 'DismissingGesture', 'ThoughtfulHeadShake'].includes(animation)) {
          // Flag for client to vary animations during longer messages
          animation = emotion.animation;
        }
        
        return {
          text: msg.text,
          audio: msg.audio,
          animation: msg.animation || animation,
          facialExpression: msg.facialExpression || emotion.facialExpression,
          lipsync: msg.lipsync,
          useVariedAnimations: msg.text.split(' ').length > 30
        };
      })
    };

    res.send(formattedResponse);
  } catch (error) {
    console.error('Error in STS:', error);
    res.status(500).json({ 
      error: 'Failed to process speech to text',
      messages: [{
        text: "Failed to process audio. Please try again.",
        animation: "SadIdle",
        facialExpression: "sad"
      }]
    });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal server error',
    details: err.message 
  });
});

app.listen(port, () => {
  console.log(`DTalk backend is running on port ${port}`);
  console.log('CORS enabled for:', ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000']);
});