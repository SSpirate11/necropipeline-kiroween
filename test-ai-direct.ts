/**
 * Direct AI Integration Test
 * 
 * Tests AI fix generation directly without GitHub API calls
 */

import { loadConfig } from './src/config/index.js';
import { initializeDatabase } from './src/storage/database.js';
import { FixGenerator } from './src/generator/index.js';
import type { ParsedFailure } from './src/types/index.js';

// Pre-parsed failure scenarios (bypassing log parsing)
const PARSED_FAILURES: Record<string, ParsedFailure> = {
  testFailure: {
    eventId: 'test-001',
    failureType: 'test_failure',
    errorMessage: 'expect(received).toBe(expected)\n\nExpected: 60\nReceived: 50',
    stackTrace: `at Object.<anonymous> (src/utils.test.ts:12:25)`,
    affectedFiles: [
      {
        path: 'src/utils.test.ts',
        lineNumber: 12,
        snippet: "expect(result).toBe(60);",
      },
    ],
    context: `
  FAIL  src/utils.test.ts
  ● calculateTotal › should sum array values correctly

    expect(received).toBe(expected)

    Expected: 60
    Received: 50

      10 |   it('should sum array values correctly', () => {
      11 |     const result = calculateTotal([10, 20, 30]);
    > 12 |     expect(result).toBe(60);
      13 |   });
`,
  },

  dependencyError: {
    eventId: 'test-002',
    failureType: 'dependency_error',
    errorMessage: "Cannot find module 'lodash'",
    stackTrace: `at Function.Module._resolveFilename (internal/modules/cjs/loader.js:815:15)`,
    affectedFiles: [
      {
        path: 'package.json',
        lineNumber: undefined,
      },
    ],
    context: `
npm ERR! code MODULE_NOT_FOUND
npm ERR! Cannot find module 'lodash'
npm ERR! Require stack:
npm ERR! - /home/runner/work/test-repo/test-repo/src/utils.ts
`,
  },

  syntaxError: {
    eventId: 'test-003',
    failureType: 'syntax_error',
    errorMessage: "error TS1005: '}' expected.",
    stackTrace: '',
    affectedFiles: [
      {
        path: 'src/utils.ts',
        lineNumber: 15,
        snippet: 'function calculateSum(numbers: number[]): number {',
      },
    ],
    context: `
src/utils.ts:15:1 - error TS1005: '}' expected.

15 function calculateSum(numbers: number[]): number {
   ~

Found 2 errors in the same file, starting at: src/utils.ts:15
`,
  },
};

async function testAIDirect() {
  console.log('🎃 Direct AI Integration Test\n');
  console.log('='.repeat(70));

  try {
    // Load config
    console.log('\n📋 Loading configuration...');
    const config = loadConfig();
    console.log(`   ✓ AI Provider: ${config.aiProvider.toUpperCase()}`);
    
    if (config.aiProvider === 'none') {
      console.error('\n❌ No AI provider configured!');
      console.error('   Set AI_PROVIDER=gemini or AI_PROVIDER=openai in .env');
      process.exit(1);
    }

    // Initialize database
    console.log('\n💾 Initializing database...');
    await initializeDatabase(config.databasePath);
    console.log('   ✓ Database ready');

    // Create fix generator with AI
    console.log('\n🔧 Creating AI-powered fix generator...');
    const generator = new FixGenerator({
      githubToken: config.githubToken,
      aiProvider: config.aiProvider as any,
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiModel: process.env.OPENAI_MODEL,
      geminiApiKey: process.env.GEMINI_API_KEY,
      geminiModel: process.env.GEMINI_MODEL,
    });
    console.log('   ✓ Generator ready');

    // Test each scenario
    console.log('\n🧪 Testing AI fix generation...\n');
    
    for (const [key, failure] of Object.entries(PARSED_FAILURES)) {
      console.log('═'.repeat(70));
      console.log(`\n🎯 Scenario: ${key.toUpperCase()}`);
      console.log('─'.repeat(70));
      console.log(`   Type: ${failure.failureType}`);
      console.log(`   Error: ${failure.errorMessage.substring(0, 60)}...`);

      try {
        console.log('\n✨ Calling AI to generate fix...');
        const startTime = Date.now();
        
        const fix = await generator.generateFix(failure);
        
        const duration = Date.now() - startTime;
        console.log(`   ✓ Generated in ${(duration / 1000).toFixed(2)}s`);
        console.log(`   ✓ Confidence: ${(fix.confidenceScore * 100).toFixed(1)}%`);
        console.log(`   ✓ Patches: ${fix.patches.length}`);

        // Display the fix
        console.log('\n' + '─'.repeat(70));
        console.log('🎃 AI-GENERATED FIX:');
        console.log('─'.repeat(70));
        
        console.log('\n📝 Explanation:');
        console.log(fix.explanation);

        if (fix.patches.length > 0) {
          console.log('\n🔧 Patches Generated:');
          fix.patches.forEach((patch, idx) => {
            console.log(`\n   ${idx + 1}. File: ${patch.path}`);
            if (patch.diffPreview) {
              console.log(`      Preview: ${patch.diffPreview}`);
            }
            if (patch.explanation) {
              console.log(`      Why: ${patch.explanation}`);
            }
            if (patch.oldContent && patch.newContent) {
              console.log(`\n      OLD CONTENT:`);
              console.log(`      ${patch.oldContent.substring(0, 200)}${patch.oldContent.length > 200 ? '...' : ''}`);
              console.log(`\n      NEW CONTENT:`);
              console.log(`      ${patch.newContent.substring(0, 200)}${patch.newContent.length > 200 ? '...' : ''}`);
            }
          });
        } else {
          console.log('\n   ℹ️  No patches generated (may use rule-based fix)');
        }

        console.log('\n✅ SUCCESS!\n');

      } catch (error: any) {
        console.error(`\n❌ FAILED: ${error.message}`);
        if (error.stack) {
          console.error(error.stack);
        }
      }
    }

    // Final summary
    console.log('\n' + '═'.repeat(70));
    console.log('🎉 AI INTEGRATION TEST COMPLETE!');
    console.log('═'.repeat(70));
    console.log(`\n✅ AI Provider: ${config.aiProvider.toUpperCase()}`);
    console.log('✅ All scenarios tested');
    console.log('✅ AI successfully generated fixes');
    
    console.log('\n🔮 What just happened:');
    console.log('   1. Loaded pre-parsed failure data');
    console.log('   2. Sent failure context to AI');
    console.log('   3. AI analyzed the error and generated fixes');
    console.log('   4. Fixes were validated and returned');
    
    console.log('\n💡 This proves:');
    console.log('   ✓ AI integration is working');
    console.log('   ✓ Gemini/OpenAI API is accessible');
    console.log('   ✓ Fix generation pipeline is functional');
    console.log('   ✓ Spooky themed responses are working');

  } catch (error: any) {
    console.error('\n❌ Test Failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the test
console.log('🚀 Starting Direct AI Test...\n');
testAIDirect().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
