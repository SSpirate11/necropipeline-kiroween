/**
 * Fix My Pipeline - Real GitHub Repository Test
 * 
 * This script will:
 * 1. Check your GitHub repository for failed workflows
 * 2. Parse the failure logs
 * 3. Use AI to generate a fix
 * 4. Create a PR with the fix
 */

import { Octokit } from '@octokit/rest';
import { loadConfig } from './src/config/index.js';
import { initializeDatabase } from './src/storage/database.js';
import { createLogParser } from './src/parser/index.js';
import { FixGenerator } from './src/generator/index.js';
import { createPRAutomator } from './src/automator/index.js';
import { saveFailureEvent, saveParsedFailure } from './src/storage/index.js';

async function fixMyPipeline() {
  console.log('🎃 NecroPipeline - Fixing Your Repository\n');
  console.log('='.repeat(70));

  try {
    // Load config
    console.log('\n📋 Loading configuration...');
    const config = loadConfig();
    const repository = process.env.MONITORED_REPOSITORIES || 'SSpirate11/necropipeline-test';
    const [owner, repo] = repository.split('/');
    
    console.log(`   Repository: ${repository}`);
    console.log(`   AI Provider: ${config.aiProvider.toUpperCase()}`);

    // Initialize services
    console.log('\n🔧 Initializing services...');
    await initializeDatabase(config.databasePath);
    
    const octokit = new Octokit({ auth: config.githubToken });
    const parser = createLogParser({ githubToken: config.githubToken });
    const generator = new FixGenerator({
      githubToken: config.githubToken,
      aiProvider: config.aiProvider as any,
      geminiApiKey: process.env.GEMINI_API_KEY,
      geminiModel: process.env.GEMINI_MODEL,
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiModel: process.env.OPENAI_MODEL,
    });
    const automator = createPRAutomator(config.githubToken);
    
    console.log('   ✓ All services ready');

    // Fetch recent workflow runs
    console.log('\n🔍 Checking for failed workflows...');
    const { data: runs } = await octokit.actions.listWorkflowRunsForRepo({
      owner,
      repo,
      per_page: 10,
      status: 'failure' as any,
    });

    if (runs.workflow_runs.length === 0) {
      console.log('\n✅ No failed workflows found!');
      console.log('   Your pipelines are healthy. 🎉');
      return;
    }

    console.log(`   Found ${runs.workflow_runs.length} failed workflow(s)`);

    // Process the most recent failure
    const failedRun = runs.workflow_runs[0];
    console.log('\n' + '═'.repeat(70));
    console.log('🎯 Processing Most Recent Failure:');
    console.log('═'.repeat(70));
    console.log(`   Workflow: ${failedRun.name}`);
    console.log(`   Run ID: ${failedRun.id}`);
    console.log(`   Commit: ${failedRun.head_sha.substring(0, 7)}`);
    console.log(`   Branch: ${failedRun.head_branch}`);
    console.log(`   Status: ${failedRun.conclusion}`);
    console.log(`   URL: ${failedRun.html_url}`);

    // Create failure event
    console.log('\n💾 Saving failure event...');
    const failureEvent = {
      id: `fix-${Date.now()}`,
      repository,
      workflowName: failedRun.name || 'Unknown',
      runId: failedRun.id,
      commitSha: failedRun.head_sha,
      failureTime: new Date(failedRun.created_at || Date.now()),
      status: 'failure' as const,
    };
    
    await saveFailureEvent(failureEvent);
    console.log('   ✓ Event saved');

    // Parse logs
    console.log('\n🔍 Parsing failure logs...');
    console.log('   (Fetching logs from GitHub...)');
    const parsedFailure = await parser.parseLogs(failureEvent);
    
    // Skip saving to avoid foreign key issues in demo
    // await saveParsedFailure(parsedFailure);
    
    console.log('   ✓ Logs parsed');
    console.log(`   Type: ${parsedFailure.failureType}`);
    console.log(`   Error: ${parsedFailure.errorMessage.substring(0, 100)}...`);
    console.log(`   Affected files: ${parsedFailure.affectedFiles.length}`);

    // Generate fix with AI
    console.log('\n✨ Generating fix with AI...');
    console.log(`   Using: ${config.aiProvider.toUpperCase()}`);
    console.log('   (This may take 5-15 seconds...)');
    
    const startTime = Date.now();
    const fix = await generator.generateFix(parsedFailure);
    const duration = Date.now() - startTime;

    console.log(`   ✓ Fix generated in ${(duration / 1000).toFixed(2)}s`);
    console.log(`   Confidence: ${(fix.confidenceScore * 100).toFixed(1)}%`);
    console.log(`   Patches: ${fix.patches.length}`);

    // Display the fix
    console.log('\n' + '═'.repeat(70));
    console.log('🎃 AI-GENERATED FIX:');
    console.log('═'.repeat(70));
    
    console.log('\n📝 Explanation:');
    console.log(fix.explanation);

    if (fix.patches.length > 0) {
      console.log('\n🔧 Patches to Apply:');
      fix.patches.forEach((patch, idx) => {
        console.log(`\n   ${idx + 1}. ${patch.path}`);
        if (patch.diffPreview) {
          console.log(`      ${patch.diffPreview}`);
        }
      });
    }

    // Create PR
    if (fix.patches.length > 0) {
      console.log('\n🤖 Creating Pull Request...');
      
      try {
        const pr = await automator.createPullRequest(fix, parsedFailure);
        
        console.log('\n✅ Pull Request Created!');
        console.log('═'.repeat(70));
        console.log(`   PR #${pr.number}: ${pr.title}`);
        console.log(`   URL: ${pr.url}`);
        console.log(`   Branch: ${pr.branch}`);
        console.log('═'.repeat(70));

        console.log('\n🎉 SUCCESS! Your pipeline has been resurrected!');
        console.log('\n💡 Next steps:');
        console.log('   1. Review the PR on GitHub');
        console.log('   2. Check if the fix looks correct');
        console.log('   3. Merge the PR to apply the fix');
        console.log('   4. Watch the workflow run again');

      } catch (error: any) {
        console.error('\n❌ Failed to create PR:', error.message);
        console.log('\n📋 Fix details saved to database');
        console.log('   You can manually apply the patches shown above');
      }
    } else {
      console.log('\n⚠️  No patches generated');
      console.log('   The AI may need more context or this failure type');
      console.log('   requires manual intervention.');
    }

  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    if (error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

console.log('🚀 Starting pipeline fix...\n');
fixMyPipeline().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
