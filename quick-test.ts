#!/usr/bin/env tsx
/**
 * Quick Test - Check if NecroPipeline is working
 */

import { initDatabase } from './src/storage/database';

async function quickTest() {
  console.log('🎃 NecroPipeline Quick Test\n');
  
  // Test 1: Database
  console.log('1. Testing Database...');
  try {
    await initDatabase();
    console.log('   ✅ Database OK\n');
  } catch (error) {
    console.error('   ❌ Database Error:', error);
    return;
  }
  
  // Test 2: Environment
  console.log('2. Checking Environment...');
  const githubToken = process.env.GITHUB_TOKEN;
  const aiProvider = process.env.AI_PROVIDER || 'kiro';
  
  console.log(`   GitHub Token: ${githubToken ? '✅ Set' : '❌ Missing'}`);
  console.log(`   AI Provider: ${aiProvider}`);
  console.log();
  
  // Test 3: API Endpoints
  console.log('3. Testing API Endpoints...');
  try {
    const healthResponse = await fetch('http://localhost:3001/health');
    if (healthResponse.ok) {
      console.log('   ✅ Health endpoint OK');
    } else {
      console.log('   ⚠️  Health endpoint returned:', healthResponse.status);
    }
    
    const statsResponse = await fetch('http://localhost:3001/api/statistics');
    if (statsResponse.ok) {
      const stats = await statsResponse.json();
      console.log('   ✅ Statistics endpoint OK');
      console.log(`      Total failures: ${stats.totalFailures}`);
      console.log(`      Resurrections: ${stats.resurrections}`);
    } else {
      console.log('   ⚠️  Statistics endpoint returned:', statsResponse.status);
    }
  } catch (error) {
    console.log('   ❌ API not running. Start with: npm run dev');
  }
  
  console.log('\n✅ Quick test complete!\n');
  console.log('Next steps:');
  console.log('1. Make sure servers are running: npm run dev');
  console.log('2. Open dashboard: http://localhost:3001');
  console.log('3. Open frontend: http://localhost:3002');
  console.log('4. Create a test repo with failing GitHub Actions\n');
}

quickTest().catch(console.error);
