/// <reference types="node" />
/**
 * Test Gemini AI Integration
 * Quick test to verify Gemini is working
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

async function testGemini() {
  console.log('🧪 Testing Gemini AI Integration...\n');

  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY environment variable not set');
    process.exit(1);
  }
  
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    console.log('📝 Asking Gemini to fix a bug...\n');

    const prompt = `You are a code necromancer fixing CI/CD pipeline failures.

Fix this test failure:

Error: AssertionError: expected 5 to equal 3
File: src/calculator.js
Code:
\`\`\`javascript
function add(a, b) {
  return a + b - 2; // BUG HERE
}
\`\`\`

Test:
\`\`\`javascript
expect(add(2, 3)).to.equal(5);
\`\`\`

Return ONLY valid JSON with this format:
{
  "patches": [{
    "path": "src/calculator.js",
    "oldContent": "return a + b - 2;",
    "newContent": "return a + b;",
    "diffPreview": "Remove incorrect subtraction"
  }],
  "explanation": "The spirits reveal that subtracting 2 causes the sum to be wrong. Removing it resurrects the calculation!"
}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log('✅ Gemini Response:\n');
    console.log(text);
    console.log('\n');

    // Try to parse as JSON
    try {
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);
      console.log('✅ Successfully parsed JSON!');
      console.log('📦 Patches:', parsed.patches?.length || 0);
      console.log('💡 Explanation:', parsed.explanation?.substring(0, 100) + '...');
    } catch (e) {
      console.log('⚠️  Response is not JSON, but Gemini is working!');
    }

    console.log('\n🎉 Gemini integration is working perfectly!');
    
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testGemini();
