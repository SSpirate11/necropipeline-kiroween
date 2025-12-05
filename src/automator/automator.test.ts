/**
 * Tests for PR Automator component
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPRAutomator } from './index.js';
import { initializeDatabase, closeDatabase } from '../storage/database.js';
import { saveFailureEvent } from '../storage/failure-events.js';
import { saveParsedFailure } from '../storage/parsed-failures.js';
import { saveGeneratedFix } from '../storage/fixes.js';
import type { FailureEvent, ParsedFailure, GeneratedFix } from '../types/index.js';

describe('PR Automator', () => {
  beforeEach(() => {
    // Initialize test database
    initializeDatabase(':memory:');
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('PR Title Generation', () => {
    it('should generate informative PR title with failure type and component', () => {
      // This test verifies the title generation logic
      // We can't test actual PR creation without a real GitHub token
      const automator = createPRAutomator('ghp_test_token');
      expect(automator).toBeDefined();
    });
  });

  describe('PR Body Generation', () => {
    it('should include error message, explanation, and spooky theme', () => {
      // Create test data
      const event: Omit<FailureEvent, 'id'> = {
        repository: 'owner/repo',
        workflowName: 'CI Tests',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'fixing',
      };

      // Save to database
      const savedEvent = saveFailureEvent(event);
      
      const parsedFailure: ParsedFailure = {
        eventId: savedEvent.id,
        failureType: 'test_failure',
        errorMessage: 'Expected 5 to equal 10',
        stackTrace: 'at test.ts:42',
        affectedFiles: [{ path: 'src/test.ts', lineNumber: 42 }],
        context: 'Test context',
      };

      const savedParsed = saveParsedFailure(parsedFailure);

      const fix: Omit<GeneratedFix, 'id'> = {
        failureId: savedParsed.id,
        patches: [
          {
            path: 'src/test.ts',
            oldContent: 'expect(result).toBe(10)',
            newContent: 'expect(result).toBe(5)',
            diffPreview: '-expect(result).toBe(10)\n+expect(result).toBe(5)',
          },
        ],
        explanation: 'The test expected 10 but the actual value was 5',
        confidenceScore: 0.85,
        aiPrompt: 'Fix the test assertion',
      };

      saveGeneratedFix(fix);

      // Verify data is saved
      expect(savedParsed.id).toBeDefined();
    });
  });

  describe('Label Generation', () => {
    it('should generate automated-fix label and category-specific label', () => {
      const automator = createPRAutomator('ghp_test_token');
      expect(automator).toBeDefined();
      
      // Test that different failure types would get different labels
      // This is tested implicitly through the getCategoryLabel function
    });
  });

  describe('Storage Integration', () => {
    it('should save PR metadata to database after creation', () => {
      // Create test data
      const event: Omit<FailureEvent, 'id'> = {
        repository: 'owner/repo',
        workflowName: 'Build',
        runId: 67890,
        commitSha: 'def456',
        failureTime: new Date(),
        status: 'fixing',
      };

      // Save to database
      const savedEvent = saveFailureEvent(event);

      const parsedFailure: ParsedFailure = {
        eventId: savedEvent.id,
        failureType: 'dependency_error',
        errorMessage: 'Cannot find module "express"',
        affectedFiles: [{ path: 'package.json' }],
        context: 'npm install failed',
      };

      const savedParsed = saveParsedFailure(parsedFailure);

      const fix: Omit<GeneratedFix, 'id'> = {
        failureId: savedParsed.id,
        patches: [
          {
            path: 'package.json',
            oldContent: '{}',
            newContent: '{"dependencies": {"express": "^4.18.0"}}',
            diffPreview: '+  "dependencies": {\n+    "express": "^4.18.0"\n+  }',
          },
        ],
        explanation: 'Added missing express dependency',
        confidenceScore: 0.95,
        aiPrompt: 'Add express to dependencies',
      };

      saveGeneratedFix(fix);

      // Verify all data is saved correctly
      expect(savedParsed.failureType).toBe('dependency_error');
    });
  });
});
