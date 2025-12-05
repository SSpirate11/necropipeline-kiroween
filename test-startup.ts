#!/usr/bin/env tsx
/**
 * Quick startup test to verify AI integration
 * Run: npx tsx test-startup.ts
 */

import { loadConfig } from './src/config/index.js';
import { createAIService } from './src/ai/index.js';

async function main() {
  console.log('🧪 Testing NecroPipeline AI Integration...\n');

  // Load config
  console.log('📋 Step 1: Loading configuration...');
  const config = loadConfig();
  console.log(`   ✅ AI Provider: ${config.aiProvider}`);
  console.log(`   ✅ Gemini Model: ${config.geminiModel || 'default'}`);
  console.log(`   ✅ API Key: ${config.geminiApiKey?.slice(0, 10)}...`);
  console.log();

  // Create AI service
  console.log('🤖 Step 2: Initializing AI service...');
  const aiService = createAIService({
    provider: config.aiProvider || 'none',
    openaiApiKey: config.openaiApiKey,
    openaiModel: config.openaiModel,
    geminiApiKey: config.geminiApiKey,
    geminiModel: config.geminiModel,
    temperature: 0.2,
    maxTokens: 2000,
  });
  console.log(`   ✅ AI Service created: ${aiService ? 'Yes' : 'No'}`);
  console.log();

  // Test AI fix generation
  if (aiService) {
    console.log('🔮 Step 3: Testing AI fix generation...');
    const testFailure = {
      id: 'test-1',
      repository: 'test/repo',
      branch: 'main',
      timestamp: new Date().toISOString(),
      errorMessage: 'TypeError: Cannot read property "length" of undefined',
      logSnippet: `
        at calculateSum (src/utils.js:15:20)
        const total = numbers.length;
      `,
      category: 'runtime-error' as const,
      severity: 'high' as const,
      status: 'pending' as const,
    };

    try {
      const fix = await aiService.generateFix(testFailure, {});
      console.log('   ✅ AI Fix Generated!');
      console.log(`   📝 Patches: ${fix.patches.length}`);
      console.log(`   💡 Explanation: ${fix.explanation.slice(0, 60)}...`);
      console.log();
      console.log('✨ SUCCESS! NecroPipeline AI is fully operational! ✨');
      console.log();
      console.log('🚀 Next steps:');
      console.log('   1. Set up GitHub webhook (see QUICKSTART.md)');
      console.log('   2. Run: npm run dev');
      console.log('   3. Watch it resurrect failed pipelines!');
      console.log();
    } catch (error) {
      console.error('   ❌ Error:', error);
      console.log();
      console.log('⚠️  AI service is configured but encountered an error.');
      console.log('   This might be a temporary API issue. Try again in a moment.');
    }
  } else {
    console.log('⚠️  AI service is disabled (AI_PROVIDER=none)');
    console.log('   To enable AI:');
    console.log('   1. Edit .env: AI_PROVIDER=gemini');
    console.log('   2. Add GEMINI_API_KEY=your-key');
    console.log('   3. Run this test again');
  }
}

main().catch(console.error);
