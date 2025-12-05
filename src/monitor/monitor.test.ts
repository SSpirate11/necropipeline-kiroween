/**
 * Tests for Pipeline Monitor component
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPipelineMonitor, type MonitorConfig } from './index.js';
import type { GitHubWebhookPayload } from '../types/index.js';
import { initializeDatabase, closeDatabase } from '../storage/database.js';

describe('Pipeline Monitor', () => {
  let config: MonitorConfig;

  beforeEach(() => {
    // Initialize test database
    initializeDatabase(':memory:');

    config = {
      githubToken: 'ghp_test_token_1234567890',
      webhookSecret: 'test_secret',
      pollingEnabled: false,
      pollingInterval: 60,
      port: 3001,
    };
  });

  afterEach(async () => {
    closeDatabase();
  });

  describe('Webhook handling', () => {
    it('should extract workflow data from valid webhook payload', async () => {
      const monitor = createPipelineMonitor(config);

      const payload: GitHubWebhookPayload = {
        action: 'completed',
        workflow_run: {
          id: 12345,
          name: 'CI Tests',
          conclusion: 'failure',
          repository: {
            full_name: 'owner/repo',
          },
          head_sha: 'abc123def456',
        },
      };

      await monitor.handleWebhook(payload);

      const queue = monitor.getQueue();
      const events = queue.retrieve();

      expect(events).toHaveLength(1);
      expect(events[0].repository).toBe('owner/repo');
      expect(events[0].workflowName).toBe('CI Tests');
      expect(events[0].runId).toBe(12345);
      expect(events[0].commitSha).toBe('abc123def456');
      expect(events[0].status).toBe('pending');
    });

    it('should ignore non-failure workflows', async () => {
      const monitor = createPipelineMonitor(config);

      const payload: GitHubWebhookPayload = {
        action: 'completed',
        workflow_run: {
          id: 12345,
          name: 'CI Tests',
          conclusion: 'success',
          repository: {
            full_name: 'owner/repo',
          },
          head_sha: 'abc123def456',
        },
      };

      await monitor.handleWebhook(payload);

      const queue = monitor.getQueue();
      const events = queue.retrieve();

      expect(events).toHaveLength(0);
    });

    it('should handle multiple concurrent failures', async () => {
      const monitor = createPipelineMonitor(config);

      const payload1: GitHubWebhookPayload = {
        action: 'completed',
        workflow_run: {
          id: 1,
          name: 'Test 1',
          conclusion: 'failure',
          repository: { full_name: 'owner/repo1' },
          head_sha: 'sha1',
        },
      };

      const payload2: GitHubWebhookPayload = {
        action: 'completed',
        workflow_run: {
          id: 2,
          name: 'Test 2',
          conclusion: 'failure',
          repository: { full_name: 'owner/repo2' },
          head_sha: 'sha2',
        },
      };

      const payload3: GitHubWebhookPayload = {
        action: 'completed',
        workflow_run: {
          id: 3,
          name: 'Test 3',
          conclusion: 'failure',
          repository: { full_name: 'owner/repo3' },
          head_sha: 'sha3',
        },
      };

      await Promise.all([
        monitor.handleWebhook(payload1),
        monitor.handleWebhook(payload2),
        monitor.handleWebhook(payload3),
      ]);

      const queue = monitor.getQueue();
      const events = queue.retrieve();

      expect(events).toHaveLength(3);
      expect(events.map((e) => e.runId).sort()).toEqual([1, 2, 3]);
    });
  });

  describe('Polling configuration', () => {
    it('should reject polling interval below 30 seconds', async () => {
      const invalidConfig = {
        ...config,
        pollingEnabled: true,
        pollingInterval: 20,
        port: 3010,
      };

      const monitor = createPipelineMonitor(invalidConfig);

      await expect(monitor.start()).rejects.toThrow(
        'Polling interval must be between 30 and 300 seconds'
      );
    });

    it('should reject polling interval above 300 seconds', async () => {
      const invalidConfig = {
        ...config,
        pollingEnabled: true,
        pollingInterval: 400,
        port: 3011,
      };

      const monitor = createPipelineMonitor(invalidConfig);

      await expect(monitor.start()).rejects.toThrow(
        'Polling interval must be between 30 and 300 seconds'
      );
    });

    it('should accept valid polling interval', async () => {
      const validConfig = {
        ...config,
        pollingEnabled: true,
        pollingInterval: 60,
        port: 3012,
      };

      const monitor = createPipelineMonitor(validConfig);

      await monitor.start();
      await monitor.stop();

      // If we get here without throwing, the interval was accepted
      expect(true).toBe(true);
    });
  });

  describe('Queue operations', () => {
    it('should persist events to database', async () => {
      const monitor = createPipelineMonitor(config);
      const queue = monitor.getQueue();

      const event = {
        repository: 'owner/repo',
        workflowName: 'Test Workflow',
        runId: 999,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending' as const,
      };

      const saved = queue.add(event);
      expect(saved.id).toBeDefined();

      const retrieved = queue.retrieve();
      expect(retrieved).toHaveLength(1);
      expect(retrieved[0].id).toBe(saved.id);
    });

    it('should retrieve all pending events', async () => {
      const monitor = createPipelineMonitor(config);
      const queue = monitor.getQueue();

      queue.add({
        repository: 'owner/repo1',
        workflowName: 'Test 1',
        runId: 1,
        commitSha: 'sha1',
        failureTime: new Date(),
        status: 'pending',
      });

      queue.add({
        repository: 'owner/repo2',
        workflowName: 'Test 2',
        runId: 2,
        commitSha: 'sha2',
        failureTime: new Date(),
        status: 'pending',
      });

      const events = queue.retrieve();
      expect(events).toHaveLength(2);
    });
  });
});

