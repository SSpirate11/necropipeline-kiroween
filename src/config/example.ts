/**
 * Example usage of the configuration module
 * This file demonstrates how to use the configuration loader and validator
 */

import {
  loadAndValidateConfig,
  ConfigurationError,
  generateWebhookSecret,
  getWebhookInstructions,
} from './index';

/**
 * Example 1: Load and validate configuration
 */
async function exampleLoadConfig() {
  try {
    console.log('Loading configuration...');
    const config = await loadAndValidateConfig();
    
    console.log('✓ Configuration loaded successfully');
    console.log(`  GitHub user authenticated`);
    console.log(`  Database: ${config.databasePath}`);
    console.log(`  Server port: ${config.port}`);
    console.log(`  Polling: ${config.pollingEnabled ? 'enabled' : 'disabled'}`);
    
    if (config.pollingEnabled) {
      console.log(`  Polling interval: ${config.pollingInterval}s`);
    }
    
    return config;
  } catch (error) {
    if (error instanceof ConfigurationError) {
      console.error('\n❌ Configuration Error\n');
      console.error(`Field: ${error.field}`);
      console.error(`Error: ${error.message}`);
      console.error(`\n💡 How to fix:\n${error.remediation}\n`);
    } else {
      console.error('Unexpected error:', error);
    }
    process.exit(1);
  }
}

/**
 * Example 2: Generate webhook configuration
 */
function exampleWebhookSetup() {
  console.log('\n=== Webhook Setup ===\n');
  
  // Generate a secure webhook secret
  const secret = generateWebhookSecret();
  
  // Get configuration instructions
  const webhookUrl = 'https://necropipeline.example.com/webhook';
  const instructions = getWebhookInstructions(webhookUrl, secret);
  
  console.log(instructions);
}

/**
 * Example 3: Handle specific configuration errors
 */
async function exampleErrorHandling() {
  try {
    const config = await loadAndValidateConfig();
    console.log('Config loaded:', config);
  } catch (error) {
    if (error instanceof ConfigurationError) {
      // Handle different error types
      switch (error.field) {
        case 'GITHUB_TOKEN':
          console.error('GitHub token issue:', error.message);
          console.error('Fix:', error.remediation);
          break;
          
        case 'WEBHOOK_SECRET':
          console.error('Webhook secret issue:', error.message);
          console.error('Generate a new one with: openssl rand -hex 20');
          break;
          
        case 'POLLING_INTERVAL':
          console.error('Polling interval issue:', error.message);
          console.error('Use a value between 30 and 300 seconds');
          break;
          
        default:
          console.error('Configuration error:', error.message);
      }
    }
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  (async () => {
    await exampleLoadConfig();
    exampleWebhookSetup();
  })();
}

export { exampleLoadConfig, exampleWebhookSetup, exampleErrorHandling };
