// import cors from "cors";
// import dotenv from "dotenv";
// import express from "express";
// import fs from 'fs/promises';
// import { openAIChain, parser } from "./modules/openAI.mjs";
// import { lipSync } from "./modules/lip-sync.mjs";
// import { sendDefaultMessages, defaultResponse } from "./modules/defaultMessages.mjs";
// import { convertAudioToText } from "./modules/whisper.mjs";
// import { voice } from "./modules/elevenLabs.mjs";

// dotenv.config();

// const elevenLabsApiKey = process.env.ELEVEN_LABS_API_KEY;
// const app = express();
// app.use(express.json({ limit: '50mb' }));

// app.use(cors({
//   origin: ['https://hubs.local:8080', 'http://localhost:8080', 'http://localhost:4000', 'http://localhost:3000'],
//   methods: ['GET', 'POST', 'OPTIONS'],
//   credentials: true,
//   allowedHeaders: ['Content-Type', 'Authorization']
// }));

// app.options('*', cors());
// const port = process.env.PORT || 3000;

// // FIXED: Proper lipsync formatting for Mozilla Hubs - matches DTalk exactly
// const formatLipsyncForHubs = (message) => {
//   console.log("Original lipsync data:", message.lipsync);
  
//   if (!message.lipsync) {
//     console.warn("No lipsync data found for message:", message.text?.substring(0, 50));
//     return {
//       ...message,
//       lipsync: { mouthCues: [] }
//     };
//   }

//   let formattedLipsync;
  
//   // Handle Rhubarb format (which is what your backend generates)
//   if (message.lipsync.mouthCues && Array.isArray(message.lipsync.mouthCues)) {
//     // CORRECTED: Better Rhubarb to viseme mapping that matches DTalk
//     const rhubarbToViseme = {
//       'A': 'aa',    // Open vowels (ah, ay)
//       'B': 'PP',    // Bilabial stops (p, b, m)
//       'C': 'I',     // Close vowels (ih, iy)
//       'D': 'aa',    // Dental/alveolar stops (d, t, n, l)
//       'E': 'O',     // Mid-open vowels (eh, ae)
//       'F': 'U',     // Close back vowels (uw, uh)
//       'G': 'FF',    // Labiodental fricatives (f, v)
//       'H': 'TH',    // Dental fricatives (th)
//       'X': 'sil'    // Silence
//     };

//     // FIXED: Proper timing and smoother transitions
//     formattedLipsync = {
//       mouthCues: message.lipsync.mouthCues.map((cue, index, array) => {
//         const viseme = rhubarbToViseme[cue.value] || 'sil';
//         const start = parseFloat(cue.start);
//         const end = parseFloat(cue.end);
        
//         // Add small overlaps for smoother transitions (like DTalk does)
//         const duration = end - start;
//         const adjustedStart = index > 0 ? Math.max(start - 0.02, 0) : start;
//         const adjustedEnd = index < array.length - 1 ? end + 0.02 : end;
        
//         return {
//           start: adjustedStart,
//           end: adjustedEnd,
//           value: viseme,
//           duration: duration
//         };
//       }).filter(cue => !isNaN(cue.start) && !isNaN(cue.end) && cue.duration > 0.01)
//     };
//   } else if (Array.isArray(message.lipsync)) {
//     formattedLipsync = {
//       mouthCues: message.lipsync.map(cue => ({
//         start: parseFloat(cue.start || cue.time || 0),
//         end: parseFloat(cue.end || (parseFloat(cue.start || 0) + 0.1)),
//         value: String(cue.value || cue.viseme || 'sil')
//       }))
//     };
//   } else {
//     console.warn("Unknown lipsync format:", message.lipsync);
//     formattedLipsync = { mouthCues: [] };
//   }

//   // Sort and clean up cues
//   formattedLipsync.mouthCues = formattedLipsync.mouthCues
//     .filter(cue => !isNaN(cue.start) && !isNaN(cue.end) && cue.value)
//     .sort((a, b) => a.start - b.start);

//   console.log(`Formatted ${formattedLipsync.mouthCues.length} mouth cues for: "${message.text?.substring(0, 30)}..."`);
  
//   return {
//     ...message,
//     lipsync: formattedLipsync
//   };
// };

// // IMPROVED: Better emotion detection that matches DTalk's system
// const determineEmotion = (text) => {
//   const textLower = text.toLowerCase();
  
//   // Sad emotions
//   if (textLower.includes('sad') || textLower.includes('sorry') || 
//       textLower.includes('regret') || textLower.includes('disappointed') ||
//       textLower.includes('unfortunate') || textLower.includes('fail')) {
//     return {
//       animation: 'SadIdle',
//       facialExpression: 'sad'
//     };
//   } 
//   // Happy emotions  
//   else if (textLower.includes('happy') || textLower.includes('great') || 
//            textLower.includes('excellent') || textLower.includes('excited') ||
//            textLower.includes('wonderful') || textLower.includes('perfect') ||
//            textLower.includes('amazing') || textLower.includes('fantastic')) {
//     return {
//       animation: 'HappyIdle', 
//       facialExpression: 'smile'
//     };
//   } 
//   // Surprised emotions
//   else if (textLower.includes('surprised') || textLower.includes('wow') || 
//            textLower.includes('incredible') || textLower.includes('unbelievable')) {
//     return {
//       animation: 'Surprised',
//       facialExpression: 'surprised'
//     };
//   } 
//   // Angry emotions
//   else if (textLower.includes('angry') || textLower.includes('upset') || 
//            textLower.includes('frustrat') || textLower.includes('mad')) {
//     return {
//       animation: 'Angry',
//       facialExpression: 'angry'
//     };
//   } 
//   // Thoughtful emotions
//   else if (textLower.includes('think') || textLower.includes('consider') ||
//            textLower.includes('ponder') || textLower.includes('reflect')) {
//     return {
//       animation: 'ThoughtfulHeadShake',
//       facialExpression: 'default'
//     };
//   } 
//   // Default talking animations based on text length
//   else {
//     const wordCount = text.split(' ').length;
//     let animation;
    
//     if (wordCount < 10) {
//       animation = 'TalkingOne';
//     } else if (wordCount < 25) {
//       animation = 'TalkingTwo';
//     } else {
//       animation = 'TalkingThree';
//     }
    
//     return {
//       animation: animation,
//       facialExpression: 'default'
//     };
//   }
// };

// app.use((req, res, next) => {
//   res.header('Access-Control-Allow-Origin', '*');
//   res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
//   res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
//   res.header('Access-Control-Allow-Credentials', 'true');
//   next();
// });

// // Settings endpoints (keep existing)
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

// app.post("/settings", async (req, res) => {
//   try {
//     const newSettings = req.body;
    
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

//     const envContent = `# OPENAI
// OPENAI_MODEL=${newSettings.openaiModel || currentEnv.OPENAI_MODEL || 'gpt-4'}
// OPENAI_API_KEY=${newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY || ''}

// # Elevenlabs
// ELEVEN_LABS_API_KEY=${newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY || ''}
// ELEVEN_LABS_VOICE_ID=${newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID || ''}
// ELEVEN_LABS_MODEL_ID=${newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID || 'eleven_multilingual_v1'}
// `;

//     await fs.writeFile('.env', envContent);

//     process.env.OPENAI_MODEL = newSettings.openaiModel || currentEnv.OPENAI_MODEL;
//     process.env.OPENAI_API_KEY = newSettings.openaiApiKey || currentEnv.OPENAI_API_KEY;
//     process.env.ELEVEN_LABS_API_KEY = newSettings.elevenLabsApiKey || currentEnv.ELEVEN_LABS_API_KEY;
//     process.env.ELEVEN_LABS_VOICE_ID = newSettings.elevenLabsVoiceId || currentEnv.ELEVEN_LABS_VOICE_ID;
//     process.env.ELEVEN_LABS_MODEL_ID = newSettings.elevenLabsModelId || currentEnv.ELEVEN_LABS_MODEL_ID;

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

// app.get("/voices", async (req, res) => {
//   try {
//     res.send(await voice.getVoices(elevenLabsApiKey));
//   } catch (error) {
//     console.error('Error getting voices:', error);
//     res.status(500).json({ error: 'Failed to get voices' });
//   }
// });

// // MAIN TTS ENDPOINT - COMPLETELY FIXED
// app.post("/tts", async (req, res) => {
//   try {
//     const userMessage = req.body.message;
//     console.log("=== TTS REQUEST ===");
//     console.log("User message:", userMessage?.substring(0, 100));
    
//     // Check for default messages first
//     const defaultMessages = await sendDefaultMessages({ userMessage });
//     if (defaultMessages) {
//       console.log("Using default messages");
//       const formattedResponse = {
//         messages: defaultMessages.map(msg => {
//           const formattedMsg = formatLipsyncForHubs(msg);
//           return {
//             text: formattedMsg.text,
//             audio: formattedMsg.audio,
//             animation: formattedMsg.animation,
//             facialExpression: formattedMsg.facialExpression,
//             lipsync: formattedMsg.lipsync
//           };
//         })
//       };
//       return res.send(formattedResponse);
//     }
    
//     // Get AI response
//     const response = await openAIChain.invoke({
//       question: userMessage
//     });
    
//     // Ensure we have an array of messages
//     let messagesToProcess = [];
//     if (response && response.messages) {
//       messagesToProcess = response.messages;
//     } else if (Array.isArray(response)) {
//       messagesToProcess = response;
//     } else {
//       messagesToProcess = [{
//         text: "I apologize, but I encountered an error. Could you please try again?",
//         facialExpression: "sad",
//         animation: "SadIdle"
//       }];
//     }
    
//     console.log(`Processing ${messagesToProcess.length} messages`);
    
//     // CRITICAL: Process through lipSync to generate audio and lipsync data
//     const processedMessages = await lipSync(messagesToProcess);
//     console.log("LipSync processing completed");
    
//     // Format messages for Mozilla Hubs
//     const formattedResponse = {
//       messages: processedMessages.map((msg, index) => {
//         console.log(`\n--- Message ${index + 1} ---`);
//         console.log("Text:", msg.text?.substring(0, 50) + "...");
        
//         const formattedMsg = formatLipsyncForHubs(msg);
//         const emotion = determineEmotion(msg.text);
        
//         return {
//           text: formattedMsg.text,
//           audio: formattedMsg.audio,
//           animation: msg.animation || emotion.animation,
//           facialExpression: msg.facialExpression || emotion.facialExpression,
//           lipsync: formattedMsg.lipsync
//         };
//       })
//     };

//     console.log("\n=== SENDING AI RESPONSE ===");
//     console.log(`Total messages: ${formattedResponse.messages.length}`);
    
//     return res.send(formattedResponse);
    
//   } catch (error) {
//     console.error("TTS Error:", error);
//     const errorResponse = [{
//       text: "I apologize, but I encountered an error. Could you please try again?",
//       animation: "SadIdle",
//       facialExpression: "sad",
//       lipsync: { mouthCues: [] }
//     }];
    
//     try {
//       const processedError = await lipSync(errorResponse);
//       const formattedError = processedError.map(formatLipsyncForHubs);
//       return res.send({ messages: formattedError });
//     } catch (e) {
//       console.error('Error processing error response:', e);
//       return res.status(500).send({ 
//         messages: [{
//           text: "I apologize, but I encountered an error. Could you please try again?",
//           facialExpression: "sad",
//           animation: "SadIdle",
//           lipsync: { mouthCues: [] }
//         }]
//       });
//     }
//   }
// });

// // STS endpoint with same fixes
// app.post("/sts", async (req, res) => {
//   try {
//     const base64Audio = req.body.audio;
//     const audioData = Buffer.from(base64Audio, "base64");
//     const userMessage = await convertAudioToText({ audioData });
    
//     console.log("=== STS REQUEST ===");
//     console.log("Transcribed:", userMessage?.substring(0, 100));
    
//     let response;
//     try {
//       response = await openAIChain.invoke({
//         question: userMessage
//       });
//     } catch (error) {
//       console.error("LLM error:", error);
//       response = { messages: defaultResponse };
//     }
    
//     let messagesToProcess = [];
    
//     if (response && response.messages) {
//       messagesToProcess = response.messages;
//     } else if (Array.isArray(response)) {
//       messagesToProcess = response;
//     } else {
//       messagesToProcess = defaultResponse;
//     }
    
//     const processedMessages = await lipSync(messagesToProcess);
    
//     const formattedResponse = {
//       messages: processedMessages.map(msg => {
//         const formattedMsg = formatLipsyncForHubs(msg);
//         const emotion = determineEmotion(msg.text);
        
//         return {
//           text: formattedMsg.text,
//           audio: formattedMsg.audio,
//           animation: msg.animation || emotion.animation,
//           facialExpression: msg.facialExpression || emotion.facialExpression,
//           lipsync: formattedMsg.lipsync
//         };
//       })
//     };

//     console.log("=== SENDING STS RESPONSE ===");
//     res.send(formattedResponse);
//   } catch (error) {
//     console.error('STS Error:', error);
//     res.status(500).json({ 
//       error: 'Failed to process speech to text',
//       messages: [{
//         text: "Failed to process audio. Please try again.",
//         animation: "SadIdle",
//         facialExpression: "sad",
//         lipsync: { mouthCues: [] }
//       }]
//     });
//   }
// });

// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).json({ 
//     error: 'Internal server error',
//     details: err.message 
//   });
// });

// app.listen(port, () => {
//   console.log(`Jack is listening on port ${port}`);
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

// FIXED: Proper lipsync formatting for Mozilla Hubs - matches DTalk exactly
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
    // CORRECTED: Better Rhubarb to viseme mapping that matches DTalk
    const rhubarbToViseme = {
      'A': 'aa',    // Open vowels (ah, ay)
      'B': 'PP',    // Bilabial stops (p, b, m)
      'C': 'I',     // Close vowels (ih, iy)
      'D': 'aa',    // Dental/alveolar stops (d, t, n, l)
      'E': 'O',     // Mid-open vowels (eh, ae)
      'F': 'U',     // Close back vowels (uw, uh)
      'G': 'FF',    // Labiodental fricatives (f, v)
      'H': 'TH',    // Dental fricatives (th)
      'X': 'sil'    // Silence
    };

    // FIXED: Proper timing and smoother transitions
    formattedLipsync = {
      mouthCues: message.lipsync.mouthCues.map((cue, index, array) => {
        const viseme = rhubarbToViseme[cue.value] || 'sil';
        const start = parseFloat(cue.start);
        const end = parseFloat(cue.end);
        
        // Add small overlaps for smoother transitions (like DTalk does)
        const duration = end - start;
        const adjustedStart = index > 0 ? Math.max(start - 0.02, 0) : start;
        const adjustedEnd = index < array.length - 1 ? end + 0.02 : end;
        
        return {
          start: adjustedStart,
          end: adjustedEnd,
          value: viseme,
          duration: duration
        };
      }).filter(cue => !isNaN(cue.start) && !isNaN(cue.end) && cue.duration > 0.01)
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

  // Sort and clean up cues
  formattedLipsync.mouthCues = formattedLipsync.mouthCues
    .filter(cue => !isNaN(cue.start) && !isNaN(cue.end) && cue.value)
    .sort((a, b) => a.start - b.start);

  console.log(`Formatted ${formattedLipsync.mouthCues.length} mouth cues for: "${message.text?.substring(0, 30)}..."`);
  
  return {
    ...message,
    lipsync: formattedLipsync
  };
};

// Replace the entire determineEmotion function with this comprehensive version:

const determineEmotion = (text) => {
  const textLower = text.toLowerCase();
  
  console.log(`=== COMPREHENSIVE EMOTION ANALYSIS ===`);
  console.log(`Analyzing text: "${text}"`);
  console.log(`Text length: ${text.length} characters`);
  
  // ANGRY emotions - Enhanced with explicit triggers
  if (textLower.includes('be angry') || textLower.includes('get angry') || 
      textLower.includes('act angry') || textLower.includes('show anger') ||
      textLower.includes('express anger') || textLower.includes('demonstrate anger') ||
      textLower.includes('look angry') || textLower.includes('seem angry') ||
      textLower.includes('appear angry') || textLower.includes('sound angry') ||
      textLower.includes('in angry way') || textLower.includes('in an angry way') ||
      textLower.includes('angrily') || textLower.includes('with anger') ||
      textLower.includes('angry') || textLower.includes('mad') || 
      textLower.includes('frustrat') || textLower.includes('annoyed') ||
      textLower.includes('furious') || textLower.includes('rage') ||
      textLower.includes('irritat') || textLower.includes('pissed') ||
      textLower.includes('outrage') || textLower.includes('livid') ||
      textLower.includes('infuriat') || textLower.includes('aggravat')) {
    console.log("✓ DETECTED: ANGRY emotion - Animation: Angry, Expression: angry");
    return {
      animation: 'Angry',
      facialExpression: 'angry',
      isEmotional: true,
      emotionType: 'angry'
    };
  }
  
  // HAPPY emotions - Enhanced with explicit triggers
  else if (textLower.includes('be happy') || textLower.includes('get happy') ||
           textLower.includes('act happy') || textLower.includes('show happiness') ||
           textLower.includes('express joy') || textLower.includes('look happy') ||
           textLower.includes('seem happy') || textLower.includes('appear happy') ||
           textLower.includes('sound happy') || textLower.includes('in happy way') ||
           textLower.includes('in a happy way') || textLower.includes('happily') ||
           textLower.includes('with joy') || textLower.includes('cheerfully') ||
           textLower.includes('happy') || textLower.includes('great') || 
           textLower.includes('excellent') || textLower.includes('excited') ||
           textLower.includes('wonderful') || textLower.includes('perfect') ||
           textLower.includes('amazing') || textLower.includes('fantastic') ||
           textLower.includes('joy') || textLower.includes('glad') ||
           textLower.includes('smile') || textLower.includes('laugh') ||
           textLower.includes('cheer') || textLower.includes('delighted')) {
    console.log("✓ DETECTED: HAPPY emotion - Animation: HappyIdle, Expression: smile");
    return {
      animation: 'HappyIdle', 
      facialExpression: 'smile',
      isEmotional: true,
      emotionType: 'happy'
    };
  }
  
  // SAD emotions - Enhanced with explicit triggers
  else if (textLower.includes('be sad') || textLower.includes('get sad') ||
           textLower.includes('act sad') || textLower.includes('show sadness') ||
           textLower.includes('express sadness') || textLower.includes('look sad') ||
           textLower.includes('seem sad') || textLower.includes('appear sad') ||
           textLower.includes('sound sad') || textLower.includes('in sad way') ||
           textLower.includes('in a sad way') || textLower.includes('sadly') ||
           textLower.includes('with sadness') || textLower.includes('sorrowfully') ||
           textLower.includes('sad') || textLower.includes('sorry') || 
           textLower.includes('regret') || textLower.includes('disappointed') ||
           textLower.includes('unfortunate') || textLower.includes('fail') ||
           textLower.includes('upset') || textLower.includes('down') ||
           textLower.includes('cry') || textLower.includes('tear') ||
           textLower.includes('depress') || textLower.includes('melancholy')) {
    console.log("✓ DETECTED: SAD emotion - Animation: SadIdle, Expression: sad");
    return {
      animation: 'SadIdle',
      facialExpression: 'sad',
      isEmotional: true,
      emotionType: 'sad'
    };
  }
  
  // SURPRISED emotions - Enhanced with explicit triggers
  else if (textLower.includes('be surprised') || textLower.includes('get surprised') ||
           textLower.includes('act surprised') || textLower.includes('show surprise') ||
           textLower.includes('express surprise') || textLower.includes('look surprised') ||
           textLower.includes('seem surprised') || textLower.includes('appear surprised') ||
           textLower.includes('sound surprised') || textLower.includes('in surprised way') ||
           textLower.includes('with surprise') || textLower.includes('surprisingly') ||
           textLower.includes('surprised') || textLower.includes('wow') || 
           textLower.includes('incredible') || textLower.includes('unbelievable') ||
           textLower.includes('shock') || textLower.includes('amaze') ||
           textLower.includes('astonish') || textLower.includes('whoa') ||
           textLower.includes('omg') || textLower.includes('unreal')) {
    console.log("✓ DETECTED: SURPRISED emotion - Animation: Surprised, Expression: surprised");
    return {
      animation: 'Surprised',
      facialExpression: 'surprised',
      isEmotional: true,
      emotionType: 'surprised'
    };
  }
  
  // THOUGHTFUL emotions - Enhanced with explicit triggers
  else if (textLower.includes('be thoughtful') || textLower.includes('show thought') ||
           textLower.includes('act thoughtful') || textLower.includes('look thoughtful') ||
           textLower.includes('think') || textLower.includes('consider') ||
           textLower.includes('ponder') || textLower.includes('reflect') ||
           textLower.includes('wonder') || textLower.includes('contemplate') ||
           textLower.includes('analyze') || textLower.includes('examine') ||
           textLower.includes('thoughtfully') || textLower.includes('thoughtful')) {
    console.log("✓ DETECTED: THOUGHTFUL emotion - Animation: ThoughtfulHeadShake, Expression: default");
    return {
      animation: 'ThoughtfulHeadShake',
      facialExpression: 'default',
      isEmotional: true,
      emotionType: 'thoughtful'
    };
  }
  
  // DEFEATED emotions - Enhanced with explicit triggers
  else if (textLower.includes('be defeated') || textLower.includes('feel defeated') ||
           textLower.includes('defeated') || textLower.includes('lose') ||
           textLower.includes('lost') || textLower.includes('failure') ||
           textLower.includes('give up') || textLower.includes('surrender') ||
           textLower.includes('hopeless') || textLower.includes('discouraged')) {
    console.log("✓ DETECTED: DEFEATED emotion - Animation: Defeated, Expression: sad");
    return {
      animation: 'Defeated',
      facialExpression: 'sad',
      isEmotional: true,
      emotionType: 'defeated'
    };
  }
  
  // DEFAULT - Neutral talking animations based on text length
  else {
    const wordCount = text.split(' ').length;
    let animation;
    
    if (wordCount < 15) {
      animation = 'TalkingOne';
    } else if (wordCount < 30) {
      animation = 'TalkingTwo';
    } else {
      animation = 'TalkingThree';
    }
    
    console.log(`✓ DETECTED: NEUTRAL response - Animation: ${animation} (${wordCount} words), Expression: default`);
    return {
      animation: animation,
      facialExpression: 'default',
      isEmotional: false,
      emotionType: 'neutral'
    };
  }
};

// Enhanced TTS endpoint that respects emotions
app.post("/tts", async (req, res) => {
  try {
    const userMessage = req.body.message;
    console.log("=== TTS REQUEST WITH EMOTION DETECTION ===");
    console.log("User message:", userMessage);
    console.log("Full message length:", userMessage?.length);
    
    // Check for default messages first
    const defaultMessages = await sendDefaultMessages({ userMessage });
    if (defaultMessages) {
      console.log("Using default messages");
      const formattedResponse = {
        messages: defaultMessages.map(msg => {
          const formattedMsg = formatLipsyncForHubs(msg);
          return {
            text: formattedMsg.text,
            audio: formattedMsg.audio,
            animation: formattedMsg.animation,
            facialExpression: formattedMsg.facialExpression,
            lipsync: formattedMsg.lipsync
          };
        })
      };
      return res.send(formattedResponse);
    }
    
    // CRITICAL: Analyze user input for emotional context FIRST
    const userEmotion = determineEmotion(userMessage);
    console.log("=== USER INPUT EMOTION ANALYSIS ===");
    console.log("User emotion detected:", userEmotion);
    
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
    
    console.log(`Processing ${messagesToProcess.length} messages with emotion context`);
    
    // ENHANCED: Process each message with user emotion context
    const enhancedMessages = messagesToProcess.map((msg, index) => {
      console.log(`\n--- Message ${index + 1} Enhanced Processing ---`);
      console.log("Original text:", msg.text);
      console.log("User requested emotion:", userEmotion.emotionType);
      
      // CRITICAL: If user requested specific emotion, use that regardless of response content
      let finalEmotion;
      if (userEmotion.isEmotional) {
        console.log("Using USER-REQUESTED emotion:", userEmotion.emotionType);
        finalEmotion = userEmotion;
      } else {
        // Only analyze response content if user didn't request specific emotion
        console.log("Analyzing RESPONSE content for emotion");
        finalEmotion = determineEmotion(msg.text);
      }
      
      console.log("Final emotion decision:", finalEmotion);
      
      return {
        ...msg,
        text: msg.text,
        animation: finalEmotion.animation,
        facialExpression: finalEmotion.facialExpression,
        isEmotional: finalEmotion.isEmotional,
        emotionType: finalEmotion.emotionType,
        userRequestedEmotion: userEmotion.isEmotional
      };
    });
    
    // Process through lipSync to generate audio and lipsync data
    console.log("Starting lipSync processing for emotion-aware messages...");
    const processedMessages = await lipSync(enhancedMessages);
    console.log("LipSync processing completed");
    
    // Format messages for Mozilla Hubs with emotion data
    const formattedResponse = {
      messages: processedMessages.map((msg, index) => {
        console.log(`\n--- Message ${index + 1} Final Format ---`);
        console.log("Text:", msg.text?.substring(0, 50) + "...");
        console.log("Final animation:", msg.animation);
        console.log("Final facial expression:", msg.facialExpression);
        console.log("Is emotional:", msg.isEmotional);
        console.log("User requested emotion:", msg.userRequestedEmotion);
        
        const formattedMsg = formatLipsyncForHubs(msg);
        
        const finalMessage = {
          text: formattedMsg.text,
          audio: formattedMsg.audio,
          animation: msg.animation, // Use the determined animation
          facialExpression: msg.facialExpression, // Use the determined facial expression
          lipsync: formattedMsg.lipsync,
          isEmotional: msg.isEmotional,
          emotionType: msg.emotionType,
          userRequestedEmotion: msg.userRequestedEmotion
        };
        
        console.log("Final message with emotion:", {
          animation: finalMessage.animation,
          facialExpression: finalMessage.facialExpression,
          isEmotional: finalMessage.isEmotional,
          emotionType: finalMessage.emotionType
        });
        
        return finalMessage;
      })
    };

    console.log("\n=== SENDING EMOTION-AWARE RESPONSE ===");
    console.log(`Total messages: ${formattedResponse.messages.length}`);
    
    return res.send(formattedResponse);
    
  } catch (error) {
    console.error("TTS Error:", error);
    const errorResponse = [{
      text: "I apologize, but I encountered an error. Could you please try again?",
      animation: "SadIdle",
      facialExpression: "sad",
      lipsync: { mouthCues: [] },
      isEmotional: true,
      emotionType: "sad"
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
          lipsync: { mouthCues: [] },
          isEmotional: true,
          emotionType: "sad"
        }]
      });
    }
  }
});

// Enhanced STS endpoint with emotion detection
app.post("/sts", async (req, res) => {
  try {
    const { audio: audioData } = req.body;
    
    if (!audioData) {
      return res.status(400).json({ error: 'No audio data provided' });
    }
    
    const userMessage = await convertAudioToText({ audioData });
    
    console.log("=== STS REQUEST WITH EMOTION DETECTION ===");
    console.log("Transcribed:", userMessage);
    
    // CRITICAL: Analyze user speech for emotional context
    const userEmotion = determineEmotion(userMessage);
    console.log("User speech emotion detected:", userEmotion);
    
    let response;
    try {
      response = await openAIChain.invoke({
        question: userMessage
      });
    } catch (error) {
      console.error("LLM error:", error);
      response = { messages: [{
        text: "I'm sorry, I couldn't process that request right now. Could you please try again?",
        facialExpression: "sad",
        animation: "SadIdle"
      }] };
    }
    
    let messagesToProcess = [];
    
    if (response && response.messages) {
      messagesToProcess = response.messages;
    } else if (Array.isArray(response)) {
      messagesToProcess = response;
    } else {
      messagesToProcess = [{
        text: "I'm sorry, I couldn't process that request right now. Could you please try again?",
        facialExpression: "sad",
        animation: "SadIdle"
      }];
    }
    
    // Apply emotion context to STS responses
    const enhancedMessages = messagesToProcess.map(msg => {
      let finalEmotion;
      if (userEmotion.isEmotional) {
        console.log("STS: Using USER-REQUESTED emotion:", userEmotion.emotionType);
        finalEmotion = userEmotion;
      } else {
        console.log("STS: Analyzing RESPONSE content for emotion");
        finalEmotion = determineEmotion(msg.text);
      }
      
      return {
        ...msg,
        animation: finalEmotion.animation,
        facialExpression: finalEmotion.facialExpression,
        isEmotional: finalEmotion.isEmotional,
        emotionType: finalEmotion.emotionType,
        userRequestedEmotion: userEmotion.isEmotional
      };
    });
    
    const processedMessages = await lipSync(enhancedMessages);
    
    const formattedResponse = {
      messages: processedMessages.map(msg => {
        const formattedMsg = formatLipsyncForHubs(msg);
        
        return {
          text: formattedMsg.text,
          audio: formattedMsg.audio,
          animation: msg.animation,
          facialExpression: msg.facialExpression,
          lipsync: formattedMsg.lipsync,
          isEmotional: msg.isEmotional,
          emotionType: msg.emotionType,
          userRequestedEmotion: msg.userRequestedEmotion
        };
      })
    };

    console.log("=== SENDING STS EMOTION-AWARE RESPONSE ===");
    res.send(formattedResponse);
  } catch (error) {
    console.error('STS Error:', error);
    res.status(500).json({ 
      error: 'Failed to process speech to text',
      messages: [{
        text: "Failed to process audio. Please try again.",
        animation: "SadIdle",
        facialExpression: "sad",
        lipsync: { mouthCues: [] },
        isEmotional: true,
        emotionType: "sad"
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