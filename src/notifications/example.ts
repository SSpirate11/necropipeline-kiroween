/**
 * Example usage of the Spooky Notification System
 */

import type {
  FailureEvent,
  ParsedFailure,
  GeneratedFix,
  PullRequest,
} from '../types/index.js';
import {
  emitSuccessNotification,
  emitFailureNotification,
  emitProgressNotification,
  ProgressTracker,
  generateSuccessNotification,
  generateFailureNotification,
} from './index.js';

/**
 * Example: Successful resurrection workflow
 */
export function exampleSuccessfulResurrection() {
  // Mock data
  const event: FailureEvent = {
    id: 'evt_123',
    repository: 'acme/awesome-app',
    workflowName: 'CI Pipeline',
    runId: 12345,
    commitSha: 'abc123',
    failureTime: new Date(),
    status: 'resurrected',
  };

  const failure: ParsedFailure = {
    eventId: 'evt_123',
    failureType: 'test_failure',
    errorMessage: 'Expected 5 to equal 6',
    affectedFiles: [{ path: 'src/calculator.ts', lineNumber: 42 }],
    context: 'Test suite: Calculator',
  };

  const fix: GeneratedFix = {
    id: 'fix_456',
    failureId: 'evt_123',
    patches: [],
    explanation: 'Fixed assertion logic',
    confidenceScore: 0.85,
    aiPrompt: 'Fix the test assertion',
  };

  const pr: PullRequest = {
    url: 'https://github.com/acme/awesome-app/pull/789',
    number: 789,
    branchName: 'necro-fix-123',
    title: 'Fix: Test failure in Calculator',
    body: 'Automated fix',
  };

  // Emit success notification
  emitSuccessNotification(event, failure, fix, pr);
  // Output: "Pipeline risen from the dead! CI Pipeline in acme/awesome-app has been resurrected."
}

/**
 * Example: Failed resurrection workflow
 */
export function exampleFailedResurrection() {
  const event: FailureEvent = {
    id: 'evt_789',
    repository: 'acme/broken-app',
    workflowName: 'Build Pipeline',
    runId: 67890,
    commitSha: 'def456',
    failureTime: new Date(),
    status: 'failed',
  };

  const failure: ParsedFailure = {
    eventId: 'evt_789',
    failureType: 'syntax_error',
    errorMessage: 'Unexpected token }',
    affectedFiles: [{ path: 'src/main.ts', lineNumber: 15 }],
    context: 'Compilation failed',
  };

  // Emit failure notification with error context
  emitFailureNotification(event, failure, 'AI generation timeout after 30 seconds');
  // Output: "The dark magic was not strong enough. Build Pipeline in acme/broken-app could not be resurrected."
}

/**
 * Example: Progress tracking during fix generation
 */
export async function exampleProgressTracking() {
  const eventId = 'evt_progress_123';

  // Create progress tracker with 5 steps
  const tracker = new ProgressTracker(eventId, 5);

  // Simulate fix generation process
  console.log('Starting fix generation...');

  await delay(500);
  tracker.nextStep('Analyzing failure logs');
  // Output: "Resurrection in progress: Fix Generation (20% complete): Analyzing failure logs"

  await delay(500);
  tracker.nextStep('Fetching relevant code from repository');
  // Output: "Resurrection in progress: Fix Generation (40% complete): Fetching relevant code from repository"

  await delay(1000);
  tracker.nextStep('Generating fix with AI');
  // Output: "Resurrection in progress: Fix Generation (60% complete): Generating fix with AI"

  await delay(500);
  tracker.nextStep('Validating fix patch syntax');
  // Output: "Resurrection in progress: Fix Generation (80% complete): Validating fix patch syntax"

  await delay(500);
  tracker.nextStep('Preparing pull request');
  // Output: "Resurrection in progress: Fix Generation (100% complete): Preparing pull request"

  tracker.complete();
  // Output: "Resurrection in progress: Fix Generation (100% complete): Complete"

  console.log('Fix generation complete!');
}

/**
 * Example: Manual progress notifications
 */
export function exampleManualProgress() {
  const eventId = 'evt_manual_456';

  // Emit individual progress notifications
  emitProgressNotification(eventId, 'Parsing', 25, 'Extracting error messages');
  emitProgressNotification(eventId, 'Parsing', 50, 'Categorizing failure type');
  emitProgressNotification(eventId, 'Parsing', 75, 'Identifying affected files');
  emitProgressNotification(eventId, 'Parsing', 100, 'Parsing complete');
}

/**
 * Example: Generate notifications without emitting
 */
export function exampleGenerateOnly() {
  const event: FailureEvent = {
    id: 'evt_gen_123',
    repository: 'test/repo',
    workflowName: 'Test Workflow',
    runId: 111,
    commitSha: 'xyz789',
    failureTime: new Date(),
    status: 'resurrected',
  };

  const failure: ParsedFailure = {
    eventId: 'evt_gen_123',
    failureType: 'dependency_error',
    errorMessage: 'Package not found',
    affectedFiles: [],
    context: 'npm install failed',
  };

  const fix: GeneratedFix = {
    id: 'fix_gen_123',
    failureId: 'evt_gen_123',
    patches: [],
    explanation: 'Added missing dependency',
    confidenceScore: 0.92,
    aiPrompt: 'Fix dependency',
  };

  const pr: PullRequest = {
    url: 'https://github.com/test/repo/pull/1',
    number: 1,
    branchName: 'necro-fix-gen',
    title: 'Fix: Dependency error',
    body: 'Auto fix',
  };

  // Generate notification without emitting
  const successNotification = generateSuccessNotification(event, failure, fix, pr);
  console.log('Success notification:', successNotification);

  const failureNotification = generateFailureNotification(event, failure);
  console.log('Failure notification:', failureNotification);
}

/**
 * Helper function to simulate async delay
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Run all examples
 */
export async function runAllExamples() {
  console.log('\n=== Example 1: Successful Resurrection ===');
  exampleSuccessfulResurrection();

  console.log('\n=== Example 2: Failed Resurrection ===');
  exampleFailedResurrection();

  console.log('\n=== Example 3: Progress Tracking ===');
  await exampleProgressTracking();

  console.log('\n=== Example 4: Manual Progress ===');
  exampleManualProgress();

  console.log('\n=== Example 5: Generate Only ===');
  exampleGenerateOnly();
}

// Uncomment to run examples
// runAllExamples().catch(console.error);
