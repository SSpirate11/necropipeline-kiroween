import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { unlinkSync } from 'fs';
import { join } from 'path';
import {
  initializeDatabase,
  closeDatabase,
  saveFailureEvent,
  getFailureEvent,
  updateFailureEventStatus,
  getFailureEventsByDateRange,
  getFailureEventsByRepository,
  getFailureEventsByStatus,
  saveParsedFailure,
  getParsedFailure,
  getParsedFailureByEventId,
  saveGeneratedFix,
  getGeneratedFix,
  getGeneratedFixByFailureId,
  savePullRequest,
  getPullRequest,
  getPullRequestByFixId,
  recordFixOutcome,
  getFixOutcome,
  saveFixPattern,
  getSimilarFixPatterns,
  calculateConfidenceScore,
  getSimilarFixesForFailure,
  calculateConfidenceScoreForFailure,
  recordFixAttempt,
  markFixAsFailed,
  markFixAsSuccessful,
  getLearningStatistics
} from './index.js';
import type { FailureEvent, ParsedFailure, GeneratedFix, PullRequest } from '../types/index.js';

const TEST_DB_PATH = join(process.cwd(), 'test-necropipeline.db');

describe('Storage Layer', () => {
  beforeEach(() => {
    // Initialize a fresh database for each test
    initializeDatabase(TEST_DB_PATH);
  });

  afterEach(() => {
    // Close and clean up the database
    closeDatabase();
    try {
      unlinkSync(TEST_DB_PATH);
    } catch (err) {
      // File might not exist
    }
  });

  describe('Failure Events', () => {
    it('should save and retrieve a failure event', () => {
      const event: Omit<FailureEvent, 'id'> = {
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date('2024-01-01T10:00:00Z'),
        status: 'pending'
      };

      const saved = saveFailureEvent(event);
      expect(saved.id).toBeDefined();
      expect(saved.repository).toBe(event.repository);

      const retrieved = getFailureEvent(saved.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.repository).toBe(event.repository);
      expect(retrieved?.workflowName).toBe(event.workflowName);
      expect(retrieved?.status).toBe('pending');
    });

    it('should update failure event status', () => {
      const event: Omit<FailureEvent, 'id'> = {
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      };

      const saved = saveFailureEvent(event);
      updateFailureEventStatus(saved.id, 'parsing');

      const retrieved = getFailureEvent(saved.id);
      expect(retrieved?.status).toBe('parsing');
    });

    it('should query events by date range', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      saveFailureEvent({
        repository: 'test/repo1',
        workflowName: 'CI',
        runId: 1,
        commitSha: 'abc1',
        failureTime: new Date('2024-01-15'),
        status: 'pending'
      });

      saveFailureEvent({
        repository: 'test/repo2',
        workflowName: 'CI',
        runId: 2,
        commitSha: 'abc2',
        failureTime: new Date('2024-02-15'),
        status: 'pending'
      });

      const events = getFailureEventsByDateRange(startDate, endDate);
      expect(events.length).toBe(1);
      expect(events[0].repository).toBe('test/repo1');
    });

    it('should query events by repository', () => {
      saveFailureEvent({
        repository: 'test/repo1',
        workflowName: 'CI',
        runId: 1,
        commitSha: 'abc1',
        failureTime: new Date(),
        status: 'pending'
      });

      saveFailureEvent({
        repository: 'test/repo2',
        workflowName: 'CI',
        runId: 2,
        commitSha: 'abc2',
        failureTime: new Date(),
        status: 'pending'
      });

      const events = getFailureEventsByRepository('test/repo1');
      expect(events.length).toBe(1);
      expect(events[0].repository).toBe('test/repo1');
    });

    it('should query events by status', () => {
      saveFailureEvent({
        repository: 'test/repo1',
        workflowName: 'CI',
        runId: 1,
        commitSha: 'abc1',
        failureTime: new Date(),
        status: 'pending'
      });

      saveFailureEvent({
        repository: 'test/repo2',
        workflowName: 'CI',
        runId: 2,
        commitSha: 'abc2',
        failureTime: new Date(),
        status: 'resurrected'
      });

      const events = getFailureEventsByStatus('pending');
      expect(events.length).toBe(1);
      expect(events[0].status).toBe('pending');
    });
  });

  describe('Parsed Failures', () => {
    it('should save and retrieve a parsed failure', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure: ParsedFailure = {
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed: expected true but got false',
        stackTrace: 'at test.js:10',
        context: 'Running unit tests',
        affectedFiles: [
          { path: 'src/test.js', lineNumber: 10, snippet: 'expect(true).toBe(false)' }
        ]
      };

      const saved = saveParsedFailure(failure);
      expect(saved.id).toBeDefined();

      const retrieved = getParsedFailure(saved.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.errorMessage).toBe(failure.errorMessage);
      expect(retrieved?.affectedFiles.length).toBe(1);
      expect(retrieved?.affectedFiles[0].path).toBe('src/test.js');
    });

    it('should retrieve parsed failure by event ID', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure: ParsedFailure = {
        eventId: event.id,
        failureType: 'syntax_error',
        errorMessage: 'Unexpected token',
        context: 'Parsing source code',
        affectedFiles: []
      };

      saveParsedFailure(failure);

      const retrieved = getParsedFailureByEventId(event.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.eventId).toBe(event.id);
    });
  });

  describe('Generated Fixes', () => {
    it('should save and retrieve a generated fix', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        context: 'Running tests',
        affectedFiles: []
      });

      const fix: Omit<GeneratedFix, 'id'> = {
        failureId: failure.id,
        explanation: 'Fixed the test assertion',
        confidenceScore: 0.85,
        aiPrompt: 'Fix the failing test',
        patches: [
          {
            path: 'src/test.js',
            oldContent: 'expect(true).toBe(false)',
            newContent: 'expect(true).toBe(true)',
            diffPreview: '- expect(true).toBe(false)\n+ expect(true).toBe(true)'
          }
        ]
      };

      const saved = saveGeneratedFix(fix);
      expect(saved.id).toBeDefined();

      const retrieved = getGeneratedFix(saved.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.explanation).toBe(fix.explanation);
      expect(retrieved?.patches.length).toBe(1);
      expect(retrieved?.patches[0].path).toBe('src/test.js');
    });

    it('should retrieve fix by failure ID', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        context: 'Running tests',
        affectedFiles: []
      });

      const fix: Omit<GeneratedFix, 'id'> = {
        failureId: failure.id,
        explanation: 'Fixed the test',
        confidenceScore: 0.9,
        aiPrompt: 'Fix it',
        patches: []
      };

      saveGeneratedFix(fix);

      const retrieved = getGeneratedFixByFailureId(failure.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.failureId).toBe(failure.id);
    });
  });

  describe('Pull Requests', () => {
    it('should save and retrieve a pull request', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        context: 'Running tests',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Fixed',
        confidenceScore: 0.9,
        aiPrompt: 'Fix',
        patches: []
      });

      const pr: PullRequest & { fixId: string } = {
        fixId: fix.id,
        url: 'https://github.com/test/repo/pull/1',
        number: 1,
        branchName: 'necro-fix-123',
        title: 'Fix test failure',
        body: 'Automated fix'
      };

      const saved = savePullRequest(pr);
      expect(saved.id).toBeDefined();

      const retrieved = getPullRequest(saved.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.url).toBe(pr.url);
      expect(retrieved?.number).toBe(1);
    });

    it('should retrieve PR by fix ID', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        context: 'Running tests',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Fixed',
        confidenceScore: 0.9,
        aiPrompt: 'Fix',
        patches: []
      });

      const pr: PullRequest & { fixId: string } = {
        fixId: fix.id,
        url: 'https://github.com/test/repo/pull/1',
        number: 1,
        branchName: 'necro-fix-123',
        title: 'Fix test failure',
        body: 'Automated fix'
      };

      savePullRequest(pr);

      const retrieved = getPullRequestByFixId(fix.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.fixId).toBe(fix.id);
    });
  });

  describe('Learning System', () => {
    it('should record and retrieve fix outcomes', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 12345,
        commitSha: 'abc123',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        context: 'Running tests',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Fixed',
        confidenceScore: 0.9,
        aiPrompt: 'Fix',
        patches: []
      });

      recordFixOutcome(fix.id, true);

      const outcome = getFixOutcome(fix.id);
      expect(outcome).not.toBeNull();
      expect(outcome?.success).toBe(true);
    });

    it('should save and retrieve fix patterns', () => {
      saveFixPattern('test_failure: assertion error', 'fix: update assertion', true);
      saveFixPattern('test_failure: assertion error', 'fix: update assertion', true);
      saveFixPattern('test_failure: assertion error', 'fix: update assertion', false);

      const patterns = getSimilarFixPatterns('test_failure: assertion error');
      expect(patterns.length).toBeGreaterThan(0);
      expect(patterns[0].successRate).toBeCloseTo(0.666, 2);
      expect(patterns[0].usageCount).toBe(3);
    });

    it('should calculate confidence scores', () => {
      saveFixPattern('test_failure', 'fix pattern 1', true);
      saveFixPattern('test_failure', 'fix pattern 2', true);
      saveFixPattern('test_failure', 'fix pattern 3', false);

      const confidence = calculateConfidenceScore('test_failure');
      expect(confidence).toBeCloseTo(0.666, 2);
    });

    it('should return default confidence when no history', () => {
      const confidence = calculateConfidenceScore('unknown_type');
      expect(confidence).toBe(0.5);
    });

    it('should handle edge case of all failures', () => {
      saveFixPattern('edge_case_type:error', 'fix 1', false);
      saveFixPattern('edge_case_type:error', 'fix 2', false);
      saveFixPattern('edge_case_type:error', 'fix 3', false);

      const confidence = calculateConfidenceScore('edge_case_type');
      expect(confidence).toBe(0.0); // All failures = 0% success rate
    });

    it('should get similar fixes for a parsed failure', () => {
      // Save some patterns
      saveFixPattern('test_failure:assertion failed', 'fix: update test', true);
      saveFixPattern('test_failure:assertion error', 'fix: update assertion', true);
      saveFixPattern('dependency_error:missing package', 'fix: add package', false);

      const failure: any = {
        eventId: 'test-event',
        failureType: 'test_failure',
        errorMessage: 'assertion failed in test',
        affectedFiles: [],
        context: 'test context'
      };

      const similarFixes = getSimilarFixesForFailure(failure, 10);

      // Should find test_failure patterns, not dependency_error
      expect(similarFixes.length).toBeGreaterThan(0);
      expect(similarFixes[0].failurePattern).toContain('test_failure');
    });

    it('should calculate confidence score for specific failure', () => {
      saveFixPattern('syntax_error:missing semicolon', 'fix: add semicolon', true);
      saveFixPattern('syntax_error:missing semicolon', 'fix: add semicolon', true);
      saveFixPattern('syntax_error:missing bracket', 'fix: add bracket', false);

      const failure: any = {
        eventId: 'test-event',
        failureType: 'syntax_error',
        errorMessage: 'missing semicolon at line 10',
        affectedFiles: [],
        context: 'syntax context'
      };

      const confidence = calculateConfidenceScoreForFailure(failure);

      // Should be high confidence due to similar successful fixes
      expect(confidence).toBeGreaterThan(0.5);
    });

    it('should record complete fix attempt', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 99999,
        commitSha: 'xyz789',
        failureTime: new Date(),
        status: 'pending'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'lint_error',
        errorMessage: 'unused variable x',
        context: 'linting',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Remove unused variable',
        confidenceScore: 0.8,
        aiPrompt: 'Fix lint error',
        patches: [{
          path: 'test.ts',
          oldContent: 'let x = 1;',
          newContent: '',
          diffPreview: '-let x = 1;'
        }]
      });

      recordFixAttempt(fix, failure, true);

      // Verify outcome was recorded
      const outcome = getFixOutcome(fix.id);
      expect(outcome).not.toBeNull();
      expect(outcome?.success).toBe(true);

      // Verify pattern was saved
      const patterns = getSimilarFixPatterns('lint_error:unused variable x');
      expect(patterns.length).toBeGreaterThan(0);
    });

    it('should mark fix as failed and update event status', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 88888,
        commitSha: 'fail123',
        failureTime: new Date(),
        status: 'fixing'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'timeout',
        errorMessage: 'workflow timeout',
        context: 'timeout context',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Increase timeout',
        confidenceScore: 0.7,
        aiPrompt: 'Fix timeout',
        patches: []
      });

      markFixAsFailed(fix.id, event.id);

      // Verify outcome was recorded as failure
      const outcome = getFixOutcome(fix.id);
      expect(outcome).not.toBeNull();
      expect(outcome?.success).toBe(false);

      // Verify event status was updated to 'failed'
      const updatedEvent = getFailureEvent(event.id);
      expect(updatedEvent?.status).toBe('failed');
    });

    it('should mark fix as successful and update event status', () => {
      const event = saveFailureEvent({
        repository: 'test/repo',
        workflowName: 'CI',
        runId: 77777,
        commitSha: 'success123',
        failureTime: new Date(),
        status: 'pr_created'
      });

      const failure = saveParsedFailure({
        eventId: event.id,
        failureType: 'env_variable_missing',
        errorMessage: 'missing API_KEY',
        context: 'env context',
        affectedFiles: []
      });

      const fix = saveGeneratedFix({
        failureId: failure.id,
        explanation: 'Add API_KEY',
        confidenceScore: 0.9,
        aiPrompt: 'Fix env var',
        patches: []
      });

      markFixAsSuccessful(fix.id, event.id);

      // Verify outcome was recorded as success
      const outcome = getFixOutcome(fix.id);
      expect(outcome).not.toBeNull();
      expect(outcome?.success).toBe(true);

      // Verify event status was updated to 'resurrected'
      const updatedEvent = getFailureEvent(event.id);
      expect(updatedEvent?.status).toBe('resurrected');
    });

    it('should get learning statistics', () => {
      // Add some patterns
      saveFixPattern('stat_test:error1', 'fix1', true);
      saveFixPattern('stat_test:error2', 'fix2', true);
      saveFixPattern('stat_test:error3', 'fix3', false);

      const stats = getLearningStatistics();

      expect(stats.totalPatterns).toBeGreaterThan(0);
      expect(stats.totalAttempts).toBeGreaterThan(0);
      expect(stats.overallSuccessRate).toBeGreaterThanOrEqual(0);
      expect(stats.overallSuccessRate).toBeLessThanOrEqual(1);
    });
  });
});
