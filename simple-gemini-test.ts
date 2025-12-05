/// <reference types="node" />
/**
 * Simple Gemini API Test
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

async function simpleTest() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY environment variable not set');
    process.exit(1);
  }
  console.log('Testing Gemini API...\n');
  
  const genAI = new GoogleGenerativeAI(apiKey);
  
  // Try different model names
  const modelsToTry = [
    'models/gemini-pro',
    'gemini-pro',
    'models/gemini-1.5-flash',
    'gemini-1.5-flash',
    'models/gemini-1.5-pro',
    'gemini-1.5-pro',
  ];
  
  for (const modelName of modelsToTry) {
    try {
      console.log(`Trying: ${modelName}...`);
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent('Say hello');
      const response = await result.response;
      const text = response.text();
      console.log(`✅ SUCCESS with ${modelName}!`);
      console.log(`Response: ${text.substring(0, 50)}...\n`);
      break;
    } catch (error: any) {
      console.log(`❌ Failed: ${error.message.substring(0, 100)}\n`);
    }
  }
}

simpleTest();
