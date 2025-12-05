/**
 * Configuration loader and validator for NecroPipeline
 * Requirements: 6.1, 6.2, 6.4
 */

import 'dotenv/config';
import { Octokit } from '@octokit/rest';
import { SystemConfig } from '../types';

/**
 * Configuration validation error with remediation suggestions
 */
export class ConfigurationError extends Error {
  constructor(
    message: string,
    public readonly field: string,
    public readonly remediation: string
  ) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

/**
 * Validates GitHub token format
 * Requirements: 6.1
 */
function validateGitHubTokenFormat(token: string): void {
  // Check for ghp_ prefix (personal access token)
  if (!token.startsWith('ghp_')) {
    throw new ConfigurationError(
      'Invalid GitHub token format: token must start with "ghp_" prefix',
      'GITHUB_TOKEN',
      'Generate a new personal access token at https://github.com/settings/tokens with "repo" and "workflow" permissions'
    );
  }

  // Check minimum length (GitHub tokens are typically 40+ characters)
  if (token.length < 40) {
    throw new ConfigurationError(
      `Invalid GitHub token format: token is too short (${token.length} characters, expected at least 40)`,
      'GITHUB_TOKEN',
      'Ensure you copied the complete token from GitHub. Tokens should be at least 40 characters long.'
    );
  }

  // Check for valid characters (alphanumeric and underscore)
  if (!/^ghp_[A-Za-z0-9_]+$/.test(token)) {
    throw new ConfigurationError(
      'Invalid GitHub token format: token contains invalid characters',
      'GITHUB_TOKEN',
      'GitHub tokens should only contain letters, numbers, and underscores after the "ghp_" prefix'
    );
  }
}

/**
 * Tests GitHub API access with the provided token
 * Requirements: 6.1
 */
async function testGitHubAPIAccess(token: string): Promise<void> {
  try {
    const octokit = new Octokit({ auth: token });
    
    // Test API access by fetching authenticated user
    const { data } = await octokit.users.getAuthenticated();
    
    console.log(`✓ GitHub API access verified for user: ${data.login}`);
  } catch (error: any) {
    if (error.status === 401) {
      throw new ConfigurationError(
        'GitHub token authentication failed: token is invalid or expired',
        'GITHUB_TOKEN',
        'Generate a new personal access token at https://github.com/settings/tokens and ensure it has not expired'
      );
    } else if (error.status === 403) {
      throw new ConfigurationError(
        'GitHub token has insufficient permissions',
        'GITHUB_TOKEN',
        'Ensure your token has "repo" and "workflow" scopes enabled at https://github.com/settings/tokens'
      );
    } else {
      throw new ConfigurationError(
        `Failed to connect to GitHub API: ${error.message}`,
        'GITHUB_TOKEN',
        'Check your internet connection and verify that GitHub is accessible'
      );
    }
  }
}

/**
 * Validates polling interval
 * Requirements: 6.5
 */
function validatePollingInterval(interval: number): void {
  if (interval < 30 || interval > 300) {
    throw new ConfigurationError(
      `Invalid polling interval: ${interval} seconds (must be between 30 and 300 seconds)`,
      'POLLING_INTERVAL',
      'Set POLLING_INTERVAL to a value between 30 and 300 seconds. Recommended: 60 seconds for balanced monitoring.'
    );
  }
}

/**
 * Validates webhook secret format
 * Requirements: 6.2
 */
function validateWebhookSecret(secret: string): void {
  if (secret.length < 16) {
    throw new ConfigurationError(
      `Webhook secret is too short (${secret.length} characters, recommended at least 16)`,
      'WEBHOOK_SECRET',
      'Use a strong random string of at least 16 characters. Generate one with: openssl rand -hex 20'
    );
  }
}

/**
 * Loads configuration from environment variables
 * Requirements: 6.1, 6.2, 6.4
 */
export function loadConfig(): SystemConfig {
  // Required: GitHub token
  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) {
    throw new ConfigurationError(
      'Missing required configuration: GITHUB_TOKEN',
      'GITHUB_TOKEN',
      'Set the GITHUB_TOKEN environment variable with a GitHub personal access token. Generate one at https://github.com/settings/tokens with "repo" and "workflow" permissions.'
    );
  }

  // Optional: Webhook secret
  const webhookSecret = process.env.WEBHOOK_SECRET;

  // Optional: Polling configuration
  const pollingEnabled = process.env.POLLING_ENABLED === 'true';
  const pollingInterval = parseInt(
    process.env.POLLING_INTERVAL || '60',
    10
  );

  // Optional: Database path
  const databasePath =
    process.env.DATABASE_PATH || './data/necropipeline.db';

  // Optional: Server port
  const port = parseInt(process.env.PORT || '3000', 10);

  // Optional: Log level
  const logLevel = process.env.LOG_LEVEL || 'info';

  // Optional: Monitored repositories (comma-separated list)
  const monitoredRepositoriesStr = process.env.MONITORED_REPOSITORIES;
  const monitoredRepositories = monitoredRepositoriesStr
    ? monitoredRepositoriesStr.split(',').map(repo => repo.trim()).filter(repo => repo.length > 0)
    : undefined;

  // Optional: AI Configuration
  const aiProvider = (process.env.AI_PROVIDER || 'none') as 'openai' | 'gemini' | 'none';
  const openaiApiKey = process.env.OPENAI_API_KEY;
  const openaiModel = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview';
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || 'gemini-1.5-pro';

  return {
    githubToken,
    webhookSecret,
    pollingEnabled,
    pollingInterval,
    monitoredRepositories,
    databasePath,
    port,
    logLevel,
    aiProvider,
    openaiApiKey,
    openaiModel,
    geminiApiKey,
    geminiModel,
  };
}

/**
 * Validates the loaded configuration
 * Requirements: 6.1, 6.2, 6.4
 */
export async function validateConfig(
  config: SystemConfig
): Promise<void> {
  const errors: ConfigurationError[] = [];

  // Validate GitHub token format
  try {
    validateGitHubTokenFormat(config.githubToken);
  } catch (error) {
    if (error instanceof ConfigurationError) {
      errors.push(error);
    }
  }

  // Validate webhook secret if provided
  if (config.webhookSecret) {
    try {
      validateWebhookSecret(config.webhookSecret);
    } catch (error) {
      if (error instanceof ConfigurationError) {
        errors.push(error);
      }
    }
  }

  // Validate polling interval if polling is enabled
  if (config.pollingEnabled) {
    try {
      validatePollingInterval(config.pollingInterval);
    } catch (error) {
      if (error instanceof ConfigurationError) {
        errors.push(error);
      }
    }
  }

  // If there are format errors, throw them before testing API access
  if (errors.length > 0) {
    throw errors[0]; // Throw the first error
  }

  // Test GitHub API access
  try {
    await testGitHubAPIAccess(config.githubToken);
  } catch (error) {
    if (error instanceof ConfigurationError) {
      throw error;
    }
    throw new ConfigurationError(
      `Unexpected error during GitHub API validation: ${error}`,
      'GITHUB_TOKEN',
      'Check the error message above for details'
    );
  }
}

/**
 * Loads and validates configuration
 * Requirements: 6.1, 6.2, 6.4
 */
export async function loadAndValidateConfig(): Promise<SystemConfig> {
  const config = loadConfig();
  await validateConfig(config);
  return config;
}

/**
 * Generates a webhook secret for GitHub configuration
 * Requirements: 6.2
 */
export function generateWebhookSecret(): string {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Provides webhook configuration instructions
 * Requirements: 6.2
 */
export function getWebhookInstructions(
  webhookUrl: string,
  secret: string
): string {
  return `
╔════════════════════════════════════════════════════════════════╗
║           GitHub Webhook Configuration Instructions            ║
╚════════════════════════════════════════════════════════════════╝

To enable automatic pipeline failure detection, configure a webhook
in your GitHub repository:

1. Go to your repository settings:
   https://github.com/[owner]/[repo]/settings/hooks

2. Click "Add webhook"

3. Configure the webhook:
   • Payload URL: ${webhookUrl}
   • Content type: application/json
   • Secret: ${secret}
   • Events: Select "Workflow runs" and "Check runs"

4. Click "Add webhook"

5. Set the WEBHOOK_SECRET environment variable:
   export WEBHOOK_SECRET="${secret}"

The webhook secret has been generated for you. Keep it secure!
`.trim();
}
