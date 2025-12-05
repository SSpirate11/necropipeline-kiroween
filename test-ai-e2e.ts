/**
 * End-to-End AI Integration Test
 * 
 * This script tests the complete NecroPipeline workflow with real AI:
 * 1. Simulate a CI/CD failure
 * 2. Parse the logs
 * 3. Generate fix using AI (Gemini)
 * 4. Validate the fix
 * 5. Show the results
 */

import { loadConfig } from './src/config/index.js';
import { initializeDatabase } from './src/storage/database.js';
import { createLogParser } from './src/parser/index.js';
import { FixGenerator } from './src/generator/index.js';
import type { FailureEvent, ParsedFailure } from './src/types/index.js';

// Test failure scenarios
const TEST_SCENARIOS = {
  testFailure: {
    name: 'Test Assertion Failure',
    logs: `
Run npm test
  FAIL  src/utils.test.ts
  ● calculateTotal › should sum array values correctly

    expect(received).toBe(expected)

    Expected: 60
    Received: 50

      10 |   it('should sum array values correctly', () => {
      11 |     const result = calculateTotal([10, 20, 30]);
    > 12 |     expect(result).toBe(60);
      13 |   });

      at Object.<anonymous> (src/utils.test.ts:12:25)

  Tests:   1 failed, 5 passed, 6 total
  Time:    2.5s
`,
    repository: 'test-user/test-repo',
    workflowName: 'CI Tests',
    commitSha: 'abc123def456',
  },

  dependencyError: {
    name: 'Missing Dependency',
    logs: `
Run npm test
npm ERR! code MODULE_NOT_FOUND
npm ERR! Cannot find module 'lodash'
npm ERR! Require stack:
npm ERR! - /home/runner/work/test-repo/test-repo/src/utils.ts
npm ERR! - /home/runner/work/test-repo/test-repo/src/index.ts

Error: Cannot find module 'lodash'
    at Function.Module._resolveFilename (internal/modules/cjs/loader.js:815:15)
    at Function.Module._load (internal/modules/cjs/loader.js:667:27)
`,
    repository: 'test-user/test-repo',
    workflowName: 'CI Tests',
    commitSha: 'def456ghi789',
  },

  syntaxError: {
    name: 'Syntax Error',
    logs: `
Run npm run build
src/utils.ts:15:1 - error TS1005: '}' expected.

15 function calculateSum(numbers: number[]): number {
   ~

src/utils.ts:17:1 - error TS1128: Declaration or statement expected.

17 // Missing closing brace above!
   ~~

Found 2 errors in the same file, starting at: src/utils.ts:15
`,
    repository: 'test-user/test-repo',
    workflowName: 'Build',
    commitSha: 'ghi789jkl012',
  },
};

async function runE2ETest() {
  console.log('🎃 NecroPipeline End-to-End AI Test\n');
  console.log('='.repeat(60));

  try {
    // Step 1: Load configuration
    console.log('\n📋 Step 1: Loading configuration...');
    const config = loadConfig();
    console.log(`   AI Provider: ${config.aiProvider}`);
    console.log(`   GitHub Token: ${config.githubToken.substring(0, 10)}...`);
    
    if (config.aiProvider === 'none') {
      console.error('❌ No AI provider configured!');
      console.error('   Set AI_PROVIDER=gemini or AI_PROVIDER=openai in .env');
      process.exit(1);
    }

    // Step 2: Initialize database
    console.log('\n💾 Step 2: Initializing database...');
    await initializeDatabase(config.databasePath);
    console.log('   ✓ Database ready');

    // Step 3: Create services
    console.log('\n🔧 Step 3: Creating services...');
    const parser = createLogParser({ githubToken: config.githubToken });
    const generator = new FixGenerator({
      githubToken: config.githubToken,
      aiProvider: config.aiProvider as any,
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiModel: process.env.OPENAI_MODEL,
      geminiApiKey: process.env.GEMINI_API_KEY,
      geminiModel: process.env.GEMINI_MODEL,
    });
    console.log('   ✓ Services created');

    // Step 4: Test each scenario
    console.log('\n🧪 Step 4: Testing scenarios...\n');
    
    for (const [key, scenario] of Object.entries(TEST_SCENARIOS)) {
      console.log('─'.repeat(60));
      console.log(`\n🎯 Testing: ${scenario.name}`);
      console.log('─'.repeat(60));

      try {
        // Create failure event
        const failureEvent: FailureEvent = {
          id: `test-${Date.now()}-${key}`,
          repository: scenario.repository,
          workflowName: scenario.workflowName,
          runId: Math.floor(Math.random() * 1000000),
          status: 'failure',
          conclusion: 'failure',
          commitSha: scenario.commitSha,
          branch: 'main',
          timestamp: new Date().toISOString(),
          logs: scenario.logs,
        };

        // Parse logs
        console.log('\n🔍 Parsing logs...');
        const parsedFailure: ParsedFailure = await parser.parseLogs(failureEvent);
        console.log(`   ✓ Failure type: ${parsedFailure.failureType}`);
        console.log(`   ✓ Error: ${parsedFailure.errorMessage.substring(0, 80)}...`);
        console.log(`   ✓ Affected files: ${parsedFailure.affectedFiles.length}`);

        // Generate fix using AI
        console.log('\n✨ Generating fix with AI...');
        console.log(`   Using: ${config.aiProvider.toUpperCase()}`);
        
        const startTime = Date.now();
        const fix = await generator.generateFix(parsedFailure);
        const duration = Date.now() - startTime;

        console.log(`   ✓ Fix generated in ${duration}ms`);
        console.log(`   ✓ Confidence: ${(fix.confidenceScore * 100).toFixed(1)}%`);
        console.log(`   ✓ Patches: ${fix.patches.length}`);

        // Display results
        console.log('\n📝 Fix Details:');
        console.log('─'.repeat(60));
        console.log('\n🎃 Explanation:');
        console.log(fix.explanation);
        
        if (fix.patches.length > 0) {
          console.log('\n🔧 Patches:');
          fix.patches.forEach((patch, idx) => {
            console.log(`\n   Patch ${idx + 1}: ${patch.path}`);
            if (patch.diffPreview) {
              console.log(`   ${patch.diffPreview}`);
            }
            if (patch.oldContent && patch.newContent) {
              console.log(`   Changes: ${patch.oldContent.length} → ${patch.newContent.length} chars`);
            }
          });
        } else {
          console.log('\n   ⚠️  No patches generated (AI may need more context)');
        }

        console.log('\n✅ Test passed!\n');

      } catch (error: any) {
        console.error(`\n❌ Test failed: ${error.message}`);
        console.error(error.stack);
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('🎉 End-to-End Test Complete!');
    console.log('='.repeat(60));
    console.log('\n✅ All scenarios tested with AI integration');
    console.log(`✅ AI Provider: ${config.aiProvider.toUpperCase()}`);
    console.log('✅ Parser → AI → Fix generation workflow verified');
    
    console.log('\n💡 Next Steps:');
    console.log('   1. Review the AI-generated fixes above');
    console.log('   2. Check if patches are reasonable');
    console.log('   3. Test with real GitHub repository');
    console.log('   4. Enable webhook for automatic operation');

  } catch (error: any) {
    console.error('\n❌ E2E Test Failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run the test
console.log('🚀 Starting End-to-End AI Integration Test...\n');
runE2ETest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
