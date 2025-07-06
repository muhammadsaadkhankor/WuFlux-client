import { execCommand } from "../utils/files.mjs";
import fs from 'fs/promises'; // Add this import

const getPhonemes = async ({ message }) => {
  try {
    const time = new Date().getTime();
    console.log(`Starting conversion for message ${message}`);
    await execCommand(
      { command: `ffmpeg -y -i audios/message_${message}.mp3 audios/message_${message}.wav` }
    );
    console.log(`Conversion done in ${new Date().getTime() - time}ms`);
    
    // Generate lip sync data
    await execCommand({
      command: `./bin/rhubarb -f json -o audios/message_${message}.json audios/message_${message}.wav -r phonetic`,
    });
    console.log(`Lip sync done in ${new Date().getTime() - time}ms`);
    
    // Read and return the generated lip sync data
    const lipsyncData = await fs.readFile(`audios/message_${message}.json`, 'utf8');
    return JSON.parse(lipsyncData);
  } catch (error) {
    console.error(`Error while getting phonemes for message ${message}:`, error);
    return null;
  }
};

export { getPhonemes };