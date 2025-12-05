/// <reference types="node" />
/**
 * List available Gemini models
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY environment variable not set');
    process.exit(1);
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    console.log('🔍 Testing available Gemini models...\n');
    
    // Test common Gemini models
    const modelsToTest = [
      'gemini-2.0-flash',
      'gemini-1.5-flash',
      'gemini-1.5-pro',
      'gemini-pro'
    ];
    
    console.log('Testing models:');
    for (const modelName of modelsToTest) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('Say hello');
        const response = await result.response;
        console.log(`  ✅ ${modelName} - Working`);
      } catch (err: any) {
        console.log(`  ❌ ${modelName} - ${err.message}`);
      }
    }
  } catch (error: any) {
    console.error('Error:', error.message);
  }
}

listModels();
