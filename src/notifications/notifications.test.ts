/**
 * Tests for Spooky Notification System
 * Requirements: 10.1, 10.3, 10.4
 */

import { describe, it, expect, beforeEach } from 'vitest';
import type {
  FailureEvent,
  ParsedFailure,
  GeneratedFix,
  PullRequest,
} from '../types/index.js';
import {
  generateSuccessNotification,
  generateFailureNotification,
  generateProgressNotification,
  emitSuccessNotification,
  emitFailureNotification,
  emitProgressNotification,
  ProgressTracker,
} from './index.js';
import { statusUpdateEmitter } from '../dashboard/realtime.js';

describe('Notification Generation', () => {
  let mockEvent: FailureEvent;
  let mockFailure: ParsedFailure;
  let mockFix: GeneratedFix;
  let mockPR: PullRequest;

  beforeEach(() => {
    mockEvent = {
      id: 'evt_test_123',
      repository: 'test/repo',
      workflowName: 'Test Workflow',
      runId: 12345,
      commitSha: 'abc123',
      failureTime: new Date('2024-01-01T00:00:00Z'),
      status: 'resurrected',
    };

    mockFailure = {
      eventId: 'evt_test_123',
      failureType: 'test_failure',
      errorMessage: 'Expected 5 to equal 6',
      affectedFiles: [{ path: 'src/test.ts', lineNumber: 42 }],
      context: 'Test suite failed',
    };

    mockFix = {
      id: 'fix_test_456',
      failureId: 'evt_test_123',
      patches: [],
      explanation: 'Fixed the assertion',
      confidenceScore: 0.85,
      aiPrompt: 'Fix test',
    };

    mockPR = {
      url: 'https://github.com/test/repo/pull/1',
      number: 1,
      branchName: 'necro-fix-123',
      title: 'Fix: Test failure',
      body: 'Automated fix',
    };
  });

  describe('generateSuccessNotification', () => {
    it('should generate notification with themed phrase', () => {
      const notification = generateSuccessNotification(
        mockEvent,
        mockFailure,
        mockFix,
        mockPR
      );

      expect(notification.type).toBe('resurrection_success');
      expect(notification.eventId).toBe('evt_test_123');
      expect(notification.message).toContain('Test Workflow');
      expect(notification.message).toContain('test/repo');
      expect(notification.timestamp).toBeInstanceOf(Date);
    });

    it('should include resurrection details', () => {
      const notification = generateSuccessNotification(
        mockEvent,
        mockFailure,
        mockFix,
        mockPR
      );

      expect(notification.details).toBeDefined();
      const details = notification.details as import('./index.js').ResurrectionDetails;
      expect(details.repository).toBe('test/repo');
      expect(details.workflowName).toBe('Test Workflow');
      expect(details.failureType).toBe('test_failure');
      expect(details.prUrl).toBe(
        'https://github.com/test/repo/pull/1'
      );
      expect(details.confidenceScore).toBe(0.85);
    });

    it('should use one of the success phrases', () => {
      const notification = generateSuccessNotification(
        mockEvent,
        mockFailure,
        mockFix,
        mockPR
      );

      const successPhrases = [
        'Pipeline risen from the dead',
        "The necromancer's spell succeeded",
        'The ancient ritual has brought life back to the code',
        'From the ashes, the pipeline emerges victorious',
        'The dark arts have prevailed',
        'Behold! The pipeline walks among the living once more',
        'The spirits have blessed this resurrection',
        'Life force restored to the fallen pipeline',
        'The curse has been lifted',
        'Victory over the forces of chaos',
      ];

      const containsPhrase = successPhrases.some((phrase) =>
        notification.message.includes(phrase)
      );
      expect(containsPhrase).toBe(true);
    });
  });

  describe('generateFailureNotification', () => {
    it('should generate notification with themed phrase', () => {
      const notification = generateFailureNotification(mockEvent, mockFailure);

      expect(notification.type).toBe('resurrection_failure');
      expect(notification.eventId).toBe('evt_test_123');
      expect(notification.message).toContain('Test Workflow');
      expect(notification.message).toContain('test/repo');
      expect(notification.timestamp).toBeInstanceOf(Date);
    });

    it('should include failure details', () => {
      const notification = generateFailureNotification(mockEvent, mockFailure);

      expect(notification.details).toBeDefined();
      const details = notification.details as import('./index.js').ResurrectionDetails;
      expect(details.repository).toBe('test/repo');
      expect(details.workflowName).toBe('Test Workflow');
      expect(details.failureType).toBe('test_failure');
      expect(details.errorMessage).toBe('Expected 5 to equal 6');
    });

    it('should use error context when provided', () => {
      const errorContext = 'AI generation timeout';
      const notification = generateFailureNotification(
        mockEvent,
        mockFailure,
        errorContext
      );

      const details = notification.details as import('./index.js').ResurrectionDetails;
      expect(details.errorMessage).toBe(errorContext);
    });

    it('should use one of the failure phrases', () => {
      const notification = generateFailureNotification(mockEvent, mockFailure);

      const failurePhrases = [
        'The dark magic was not strong enough',
        'The spell failed',
        'The spirits reject this offering',
        'The ancient powers remain dormant',
        'The resurrection ritual has faltered',
        'The necromantic energies dissipate',
        'Alas, the pipeline remains in eternal slumber',
        'The forces of darkness prevail',
        'The incantation was incomplete',
        'The graveyard keeps its secrets',
      ];

      const containsPhrase = failurePhrases.some((phrase) =>
        notification.message.includes(phrase)
      );
      expect(containsPhrase).toBe(true);
    });
  });

  describe('generateProgressNotification', () => {
    it('should generate progress notification', () => {
      const notification = generateProgressNotification(
        'evt_123',
        'Fix Generation',
        50,
        'Generating fix with AI'
      );

      expect(notification.type).toBe('progress');
      expect(notification.eventId).toBe('evt_123');
      expect(notification.message).toContain('Fix Generation');
      expect(notification.message).toContain('50%');
      expect(notification.timestamp).toBeInstanceOf(Date);
    });

    it('should include progress details', () => {
      const notification = generateProgressNotification(
        'evt_123',
        'Parsing',
        75,
        'Extracting error messages'
      );

      expect(notification.details).toBeDefined();
      const details = notification.details as import('./index.js').ProgressDetails;
      expect(details.stage).toBe('Parsing');
      expect(details.percentComplete).toBe(75);
      expect(details.currentStep).toBe('Extracting error messages');
    });
  });
});

describe('Notification Emission', () => {
  let mockEvent: FailureEvent;
  let mockFailure: ParsedFailure;
  let mockFix: GeneratedFix;
  let mockPR: PullRequest;

  beforeEach(() => {
    // Remove all listeners to prevent cross-test contamination
    statusUpdateEmitter.removeAllListeners();

    mockEvent = {
      id: 'evt_emit_123',
      repository: 'test/repo',
      workflowName: 'Test Workflow',
      runId: 12345,
      commitSha: 'abc123',
      failureTime: new Date(),
      status: 'resurrected',
    };

    mockFailure = {
      eventId: 'evt_emit_123',
      failureType: 'test_failure',
      errorMessage: 'Test failed',
      affectedFiles: [],
      context: 'Test context',
    };

    mockFix = {
      id: 'fix_emit_456',
      failureId: 'evt_emit_123',
      patches: [],
      explanation: 'Fixed',
      confidenceScore: 0.9,
      aiPrompt: 'Fix',
    };

    mockPR = {
      url: 'https://github.com/test/repo/pull/1',
      number: 1,
      branchName: 'necro-fix',
      title: 'Fix',
      body: 'Body',
    };
  });

  describe('emitSuccessNotification', () => {
    it('should emit status update via WebSocket', () => {
      return new Promise<void>((resolve) => {
        statusUpdateEmitter.onStatusUpdate((update) => {
          expect(update.type).toBe('resurrected');
          expect(update.eventId).toBe('evt_emit_123');
          expect(update.data.success).toBe(true);
          expect(update.data.notification).toBeDefined();
          expect(update.data.notification.type).toBe('resurrection_success');
          resolve();
        });

        emitSuccessNotification(mockEvent, mockFailure, mockFix, mockPR);
      });
    });
  });

  describe('emitFailureNotification', () => {
    it('should emit status update via WebSocket', () => {
      return new Promise<void>((resolve) => {
        statusUpdateEmitter.onStatusUpdate((update) => {
          expect(update.type).toBe('resurrected');
          expect(update.eventId).toBe('evt_emit_123');
          expect(update.data.success).toBe(false);
          expect(update.data.notification).toBeDefined();
          expect(update.data.notification.type).toBe('resurrection_failure');
          resolve();
        });

        emitFailureNotification(mockEvent, mockFailure);
      });
    });

    it('should include error context in notification', () => {
      return new Promise<void>((resolve) => {
        const errorContext = 'Timeout occurred';

        statusUpdateEmitter.onStatusUpdate((update) => {
          expect(update.data.notification.details.errorMessage).toBe(
            errorContext
          );
          resolve();
        });

        emitFailureNotification(mockEvent, mockFailure, errorContext);
      });
    });
  });

  describe('emitProgressNotification', () => {
    it('should emit status update via WebSocket', () => {
      return new Promise<void>((resolve) => {
        statusUpdateEmitter.onStatusUpdate((update) => {
          expect(update.type).toBe('fix_generated');
          expect(update.eventId).toBe('evt_progress_123');
          expect(update.data.progress).toBe(true);
          expect(update.data.notification).toBeDefined();
          expect(update.data.notification.type).toBe('progress');
          resolve();
        });

        emitProgressNotification(
          'evt_progress_123',
          'Parsing',
          50,
          'Extracting errors'
        );
      });
    });
  });
});

describe('ProgressTracker', () => {
  beforeEach(() => {
    // Remove all listeners to prevent cross-test contamination
    statusUpdateEmitter.removeAllListeners();
  });

  it('should track progress through multiple steps', () => {
    return new Promise<void>((resolve) => {
      const tracker = new ProgressTracker('evt_tracker_123', 5);
      let updateCount = 0;
      const expectedPercents = [20, 40, 60, 80, 100];

      const handler = (update: any) => {
        if (
          update.eventId === 'evt_tracker_123' &&
          update.data.notification?.type === 'progress'
        ) {
          const percent = update.data.notification.details.percentComplete;
          expect(percent).toBe(expectedPercents[updateCount]);
          updateCount++;

          if (updateCount === 5) {
            statusUpdateEmitter.offStatusUpdate(handler);
            resolve();
          }
        }
      };

      statusUpdateEmitter.onStatusUpdate(handler);

      tracker.nextStep('Step 1');
      tracker.nextStep('Step 2');
      tracker.nextStep('Step 3');
      tracker.nextStep('Step 4');
      tracker.nextStep('Step 5');
    });
  });

  it('should emit complete notification', () => {
    return new Promise<void>((resolve) => {
      const tracker = new ProgressTracker('evt_complete_123', 2);
      let completeReceived = false;

      const handler = (update: any) => {
        if (
          update.eventId === 'evt_complete_123' &&
          update.data.notification?.type === 'progress' &&
          update.data.notification.details.currentStep === 'Complete'
        ) {
          completeReceived = true;
          expect(update.data.notification.details.percentComplete).toBe(100);
          statusUpdateEmitter.offStatusUpdate(handler);
          resolve();
        }
      };

      statusUpdateEmitter.onStatusUpdate(handler);

      tracker.nextStep('Step 1');
      tracker.nextStep('Step 2');
      tracker.complete();

      setTimeout(() => {
        if (!completeReceived) {
          statusUpdateEmitter.offStatusUpdate(handler);
          throw new Error('Complete notification not received');
        }
      }, 1000);
    });
  });

  it('should calculate correct percentages', () => {
    return new Promise<void>((resolve) => {
      const tracker = new ProgressTracker('evt_percent_123', 4);
      const receivedPercents: number[] = [];

      const handler = (update: any) => {
        if (
          update.eventId === 'evt_percent_123' &&
          update.data.notification?.type === 'progress'
        ) {
          receivedPercents.push(
            update.data.notification.details.percentComplete
          );

          if (receivedPercents.length === 4) {
            expect(receivedPercents).toEqual([25, 50, 75, 100]);
            statusUpdateEmitter.offStatusUpdate(handler);
            resolve();
          }
        }
      };

      statusUpdateEmitter.onStatusUpdate(handler);

      tracker.nextStep('Step 1');
      tracker.nextStep('Step 2');
      tracker.nextStep('Step 3');
      tracker.nextStep('Step 4');
    });
  });

  it('should include step names in notifications', () => {
    return new Promise<void>((resolve) => {
      const tracker = new ProgressTracker('evt_names_123', 3);
      const stepNames = [
        'Analyzing logs',
        'Generating fix',
        'Creating PR',
      ];
      let stepIndex = 0;

      const handler = (update: any) => {
        if (
          update.eventId === 'evt_names_123' &&
          update.data.notification?.type === 'progress'
        ) {
          expect(update.data.notification.details.currentStep).toBe(
            stepNames[stepIndex]
          );
          stepIndex++;

          if (stepIndex === 3) {
            statusUpdateEmitter.offStatusUpdate(handler);
            resolve();
          }
        }
      };

      statusUpdateEmitter.onStatusUpdate(handler);

      tracker.nextStep(stepNames[0]);
      tracker.nextStep(stepNames[1]);
      tracker.nextStep(stepNames[2]);
    });
  });
});
