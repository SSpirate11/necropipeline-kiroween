#!/usr/bin/env tsx
/**
 * Manual Test Script for NecroPipeline
 * 
 * This script allows you to manually test different components:
 * 1. Database operations
 * 2. Log parsing
 * 3. Fix generation
 * 4. Dashboard API
 */

import { initDatabase } from './src/storage/database';
import { parseFailureLogs } from './src/parser';
import { createFixGenerator } from './src/generator';
import { getStatistics, getFailures, getLeaderboard } from './src/dashboard';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testDatabase() {
  console.log('\n📦 Testing Database...');
  try {
    await initDatabase();
    console.log('   ✅ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('   ❌ Database error:', error);
    return false;
  }
}

async function testLogParsing() {
  console.log('\n🔍 Testing Log Parser...');
  
  const sampleLogs = [
    {
      name: 'Missing Dependency',
      log: `
npm ERR! code MODULE_NOT_FOUND
npm ERR! Cannot find module 'lodash'
npm ERR! Require stack:
npm ERR! - /home/runner/work/test/test.ts
      `.trim()
    },
    {
      name: 'Syntax Error',
      log: `
SyntaxError: Unexpected token '}'
    at Module._compile (internal/modules/cjs/loader.js:723:23)
    at Object.Module._extensions..js (internal/modules/cjs/loader.js:789:10)
      `.trim()
    },
    {
      name: 'Test Failure',
      log: `
● calculateTotal › should sum array values

  expect(received).toBe(expected)

  Expected: 60
  Received: 50

  at Object.<anonymous> (src/utils.test.ts:10:25)
      `.trim()
    }
  ];
  
  for (const sample of sampleLogs) {
    console.log(`\n   Testing: ${sample.name}`);
    try {
      const result = await parseFailureLogs({
        eventId: 'test_' + Date.now(),
        logs: sample.log,
        repository: 'test/repo',
        workflowName: 'Test Workflow',
        commitSha: 'abc123',
        branch: 'main'
      });
      
      console.log(`   ✅ Parsed successfully`);
      console.log(`      Type: ${result.failureType}`);
      console.log(`      Error: ${result.errorMessage.substring(0, 50)}...`);
    } catch (error) {
      console.error(`   ❌ Parse error:`, error);
    }
  }
}

async function testFixGeneration() {
  console.log('\n✨ Testing Fix Generator...');
  
  const mockParsedFailure = {
    eventId: 'test_' + Date.now(),
    failureType: 'dependency_error' as const,
    errorMessage: "Cannot find module 'lodash'",
    stackTrace: '',
    affectedFiles: [{ path: 'test/example.test.ts', lineNumber: 1 }],
    context: 'npm ERR! Cannot find module \'lodash\'',
    repository: 'test/repo',
    workflowName: 'CI Tests',
    commitSha: 'abc123',
    branch: 'main'
  };
  
  try {
    const githubToken = process.env.GITHUB_TOKEN;
    if (!githubToken) {
      console.log('   ⚠️  Skipping (GITHUB_TOKEN not set)');
      return;
    }
    
    console.log('   🤖 Generating fix for dependency error...');
    const generator = createFixGenerator({ githubToken });
    const fix = await generator.generateFix(mockParsedFailure);
    
    console.log('   ✅ Fix generated successfully');
    console.log(`      Confidence: ${(fix.confidenceScore * 100).toFixed(0)}%`);
    console.log(`      Patches: ${fix.patches.length} file(s)`);
    console.log(`      Explanation: ${fix.explanation.substring(0, 80)}...`);
  } catch (error) {
    console.error('   ❌ Fix generation error:', error);
  }
}

async function testDashboardAPI() {
  console.log('\n📊 Testing Dashboard API...');
  
  try {
    const stats = await getStatistics();
    console.log('   ✅ Statistics retrieved');
    console.log(`      Total failures: ${stats.totalFailures}`);
    console.log(`      Resurrections: ${stats.resurrections}`);
    console.log(`      Success rate: ${(stats.successRate * 100).toFixed(1)}%`);
    
    const failures = await getFailures();
    console.log(`\n   ✅ Failures retrieved: ${failures.length} total`);
    
    const leaderboard = await getLeaderboard();
    console.log(`   ✅ Leaderboard retrieved: ${leaderboard.length} repos`);
    
  } catch (error) {
    console.error('   ❌ Dashboard API error:', error);
  }
}

async function runAllTests() {
  console.log('🎃 NecroPipeline Manual Test Suite\n');
  console.log('=' .repeat(50));
  
  const dbOk = await testDatabase();
  if (!dbOk) {
    console.log('\n❌ Database test failed. Fix database issues before continuing.');
    process.exit(1);
  }
  
  await testLogParsing();
  await testFixGeneration();
  await testDashboardAPI();
  
  console.log('\n' + '='.repeat(50));
  console.log('\n✅ All tests completed!\n');
  console.log('Next steps:');
  console.log('1. Check the dashboard at http://localhost:3001');
  console.log('2. Set up a test repository with GitHub Actions');
  console.log('3. Configure webhook or enable polling');
  console.log('4. Trigger a real workflow failure\n');
}

// Run all tests
runAllTests().catch(error => {
  console.error('\n❌ Test suite failed:', error);
  process.exit(1);
});
