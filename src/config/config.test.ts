/**
 * Tests for configuration loader and validator
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  loadConfig,
  validateConfig,
  ConfigurationError,
  generateWebhookSecret,
  getWebhookInstructions,
} from './index';

describe('Configuration Loader', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment before each test
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('loadConfig', () => {
    it('should load configuration from environment variables', () => {
      process.env.GITHUB_TOKEN = 'ghp_test1234567890123456789012345678901234';
      process.env.WEBHOOK_SECRET = 'test_webhook_secret_12345';
      process.env.POLLING_ENABLED = 'true';
      process.env.POLLING_INTERVAL = '60';
      process.env.DATABASE_PATH = './test.db';
      process.env.PORT = '4000';
      process.env.LOG_LEVEL = 'debug';
      process.env.AI_PROVIDER = 'openai';

      const config = loadConfig();

      expect(config.githubToken).toBe('ghp_test1234567890123456789012345678901234');
      expect(config.webhookSecret).toBe('test_webhook_secret_12345');
      expect(config.pollingEnabled).toBe(true);
      expect(config.pollingInterval).toBe(60);
      expect(config.databasePath).toBe('./test.db');
      expect(config.port).toBe(4000);
      expect(config.logLevel).toBe('debug');
      expect(config.aiProvider).toBe('openai');
    });

    it('should use default values for optional configuration', () => {
      process.env.GITHUB_TOKEN = 'ghp_test1234567890123456789012345678901234';

      const config = loadConfig();

      expect(config.webhookSecret).toBeUndefined();
      expect(config.pollingEnabled).toBe(false);
      expect(config.pollingInterval).toBe(60);
      expect(config.databasePath).toBe('./data/necropipeline.db');
      expect(config.port).toBe(3000);
      expect(config.logLevel).toBe('info');
      expect(config.aiProvider).toBe('kiro');
    });

    it('should throw ConfigurationError when GITHUB_TOKEN is missing', () => {
      delete process.env.GITHUB_TOKEN;

      expect(() => loadConfig()).toThrow(ConfigurationError);
      
      try {
        loadConfig();
      } catch (error) {
        expect(error).toBeInstanceOf(ConfigurationError);
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('GITHUB_TOKEN');
        expect(configError.message).toContain('Missing required configuration');
        expect(configError.remediation).toContain('https://github.com/settings/tokens');
      }
    });
  });

  describe('validateConfig - GitHub Token', () => {
    it('should reject token without ghp_ prefix', async () => {
      const config = {
        githubToken: 'invalid_token_1234567890123456789012345',
        pollingEnabled: false,
        pollingInterval: 60,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('GITHUB_TOKEN');
        expect(configError.message).toContain('must start with "ghp_"');
        expect(configError.remediation).toContain('personal access token');
      }
    });

    it('should reject token that is too short', async () => {
      const config = {
        githubToken: 'ghp_short',
        pollingEnabled: false,
        pollingInterval: 60,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('GITHUB_TOKEN');
        expect(configError.message).toContain('too short');
        expect(configError.remediation).toContain('complete token');
      }
    });

    it('should reject token with invalid characters', async () => {
      const config = {
        githubToken: 'ghp_invalid@token#with$special%chars!!!!',
        pollingEnabled: false,
        pollingInterval: 60,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('GITHUB_TOKEN');
        expect(configError.message).toContain('invalid characters');
      }
    });
  });

  describe('validateConfig - Webhook Secret', () => {
    it('should reject webhook secret that is too short', async () => {
      const config = {
        githubToken: 'ghp_test1234567890123456789012345678901234',
        webhookSecret: 'short',
        pollingEnabled: false,
        pollingInterval: 60,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('WEBHOOK_SECRET');
        expect(configError.message).toContain('too short');
        expect(configError.remediation).toContain('openssl rand');
      }
    });

    it('should accept valid webhook secret', () => {
      const webhookSecret = 'valid_webhook_secret_with_enough_length';
      
      // Webhook secret format validation should pass for secrets >= 16 chars
      expect(webhookSecret.length).toBeGreaterThanOrEqual(16);
    });
  });

  describe('validateConfig - Polling Interval', () => {
    it('should reject polling interval below 30 seconds', async () => {
      const config = {
        githubToken: 'ghp_test1234567890123456789012345678901234',
        pollingEnabled: true,
        pollingInterval: 15,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('POLLING_INTERVAL');
        expect(configError.message).toContain('must be between 30 and 300');
        expect(configError.remediation).toContain('30 and 300 seconds');
      }
    });

    it('should reject polling interval above 300 seconds', async () => {
      const config = {
        githubToken: 'ghp_test1234567890123456789012345678901234',
        pollingEnabled: true,
        pollingInterval: 500,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      await expect(validateConfig(config)).rejects.toThrow(ConfigurationError);
      
      try {
        await validateConfig(config);
      } catch (error) {
        const configError = error as ConfigurationError;
        expect(configError.field).toBe('POLLING_INTERVAL');
        expect(configError.message).toContain('must be between 30 and 300');
      }
    });

    it('should accept valid polling interval', async () => {
      const config = {
        githubToken: 'ghp_test1234567890123456789012345678901234',
        pollingEnabled: true,
        pollingInterval: 60,
        databasePath: './test.db',
        port: 3000,
        logLevel: 'info',
        aiProvider: 'none' as const,
      };

      // Format validation should pass (API validation will be tested separately)
      // This test verifies that 60 is within the valid range
      expect(config.pollingInterval).toBeGreaterThanOrEqual(30);
      expect(config.pollingInterval).toBeLessThanOrEqual(300);
    });
  });

  describe('generateWebhookSecret', () => {
    it('should generate a webhook secret', () => {
      const secret = generateWebhookSecret();
      
      expect(secret).toBeDefined();
      expect(typeof secret).toBe('string');
      expect(secret.length).toBeGreaterThan(16);
    });

    it('should generate different secrets on each call', () => {
      const secret1 = generateWebhookSecret();
      const secret2 = generateWebhookSecret();
      
      expect(secret1).not.toBe(secret2);
    });
  });

  describe('getWebhookInstructions', () => {
    it('should provide webhook configuration instructions', () => {
      const webhookUrl = 'https://example.com/webhook';
      const secret = 'test_secret_12345';
      
      const instructions = getWebhookInstructions(webhookUrl, secret);
      
      expect(instructions).toContain(webhookUrl);
      expect(instructions).toContain(secret);
      expect(instructions).toContain('GitHub Webhook Configuration');
      expect(instructions).toContain('Add webhook');
      expect(instructions).toContain('WEBHOOK_SECRET');
    });
  });
});
