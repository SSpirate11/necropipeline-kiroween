/// <reference types="node" />
/**
 * Quick Test for Gemini AI Integration
 * Run with: npx tsx test-ai.ts
 */

import { GeminiService } from './src/ai/gemini-service.js';
import type { ParsedFailure } from './src/types/index.js';

async function testGemini() {
  console.log('🧪 Testing Gemini AI Integration\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test failure scenario
  const testFailure: ParsedFailure = {
    eventId: 'test-123',
    failureType: 'test_failure',
    errorMessage: 'AssertionError: expected 5 to equal 3',
    stackTrace: `
      at Context.<anonymous> (test/calculator.test.js:10:23)
      at processImmediate (internal/timers.js:461:21)
    `,
    affectedFiles: [
      {
        path: 'src/calculator.js',
        lineNumber: 5,
        snippet: `
function add(a, b) {
  return a + b - 2; // BUG: subtracting 2 by mistake
}
        `,
      },
    ],
    context: 'Unit test for calculator add function',
  };

  const repoContext = `
--- src/calculator.js ---
function add(a, b) {
  return a + b - 2; // BUG
}

function subtract(a, b) {
  return a - b;
}

module.exports = { add, subtract };

--- test/calculator.test.js ---
const { add } = require('../src/calculator');

describe('Calculator', () => {
  it('should add numbers correctly', () => {
    expect(add(2, 3)).to.equal(5); // FAILS: gets 3 instead of 5
  });
});
  `;

  try {
    // Create Gemini service
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      console.error('❌ Error: GEMINI_API_KEY environment variable not set');
      process.exit(1);
    }
    const gemini = new GeminiService({
      apiKey: apiKey,
      model: 'gemini-1.5-flash',
    });

    console.log(`🤖 Provider: ${gemini.getProvider()}\n`);
    console.log('📋 Test Scenario:');
    console.log(`   Type: ${testFailure.failureType}`);
    console.log(`   Error: ${testFailure.errorMessage}`);
    console.log(`   File: ${testFailure.affectedFiles[0].path}\n`);

    console.log('🔮 Asking Gemini to fix the bug...\n');

    // Generate fix
    const startTime = Date.now();
    const response = await gemini.generateFix(testFailure, repoContext);
    const duration = Date.now() - startTime;

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('✨ AI Response:\n');

    if (response.patches.length > 0) {
      console.log(`📝 Generated ${response.patches.length} patch(es):\n`);
      
      response.patches.forEach((patch, i) => {
        console.log(`Patch ${i + 1}:`);
        console.log(`  File: ${patch.path}`);
        console.log(`  Change: ${patch.diffPreview}`);
        console.log(`  Old: ${patch.oldContent.trim()}`);
        console.log(`  New: ${patch.newContent.trim()}`);
        console.log('');
      });
    } else {
      console.log('⚠️  No patches generated');
    }

    console.log(`💬 Explanation:\n   ${response.explanation}\n`);
    
    if (response.reasoning) {
      console.log(`🧠 Reasoning:\n   ${response.reasoning}\n`);
    }

    console.log(`⏱️  Time: ${duration}ms\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    if (response.patches.length > 0) {
      console.log('✅ SUCCESS! Gemini AI is working!\n');
      console.log('🎃 Your NecroPipeline is ready to resurrect failed builds!\n');
      console.log('Next steps:');
      console.log('  1. Add your GitHub token to .env');
      console.log('  2. Run: npm run dev');
      console.log('  3. Watch the magic happen! 👻\n');
    } else {
      console.log('⚠️  AI responded but generated no patches.');
      console.log('   This might be a prompt issue. Check the response above.\n');
    }

  } catch (error: any) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    console.log('❌ ERROR:\n');
    console.error(error.message);
    console.log('\nPossible issues:');
    console.log('  • Invalid API key');
    console.log('  • Network connection problem');
    console.log('  • API quota exceeded');
    console.log('  • Gemini API service down\n');
    process.exit(1);
  }
}

// Run test
testGemini().catch(console.error);
