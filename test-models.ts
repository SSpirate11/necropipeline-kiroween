/// <reference types="node" />
import { GoogleGenerativeAI } from '@google/generative-ai';

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY environment variable not set');
    process.exit(1);
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    // Try gemini-pro (older stable model)
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent('Say hello');
    const response = await result.response;
    console.log('✅ gemini-pro works!');
    console.log('Response:', response.text());
  } catch (error: any) {
    console.error('Error:', error.message);
  }
}

listModels();
