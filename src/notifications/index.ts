/**
 * Spooky Notification System
 * Generates themed notifications for resurrection events
 * Requirements: 10.1, 10.3, 10.4
 */

import type {
  FailureEvent,
  ParsedFailure,
  GeneratedFix,
  PullRequest,
} from '../types/index.js';
import { statusUpdateEmitter } from '../dashboard/realtime.js';

/**
 * Notification types
 */
export type NotificationType =
  | 'resurrection_success'
  | 'resurrection_failure'
  | 'progress';

/**
 * Notification structure
 */
export interface Notification {
  type: NotificationType;
  eventId: string;
  message: string;
  details?: ResurrectionDetails | ProgressDetails;
  timestamp: Date;
}

/**
 * Details for resurrection notifications
 */
export interface ResurrectionDetails {
  repository: string;
  workflowName: string;
  failureType: string;
  errorMessage?: string;
  prUrl?: string;
  confidenceScore?: number;
}

/**
 * Details for progress notifications
 */
export interface ProgressDetails {
  stage: string;
  percentComplete: number;
  currentStep: string;
}

/**
 * Themed phrases for successful resurrections
 * Requirements: 10.1
 */
const SUCCESS_PHRASES = [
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

/**
 * Themed phrases for failed resurrections
 * Requirements: 10.4
 */
const FAILURE_PHRASES = [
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

/**
 * Get a random themed phrase from an array
 */
function getRandomPhrase(phrases: string[]): string {
  return phrases[Math.floor(Math.random() * phrases.length)];
}

/**
 * Generate notification for successful resurrection
 * Requirements: 10.1
 */
export function generateSuccessNotification(
  event: FailureEvent,
  failure: ParsedFailure,
  fix: GeneratedFix,
  pr: PullRequest
): Notification {
  const themedPhrase = getRandomPhrase(SUCCESS_PHRASES);

  const message = `${themedPhrase}! ${event.workflowName} in ${event.repository} has been resurrected.`;

  return {
    type: 'resurrection_success',
    eventId: event.id,
    message,
    details: {
      repository: event.repository,
      workflowName: event.workflowName,
      failureType: failure.failureType,
      prUrl: pr.url,
      confidenceScore: fix.confidenceScore,
    },
    timestamp: new Date(),
  };
}

/**
 * Generate notification for failed resurrection
 * Requirements: 10.4
 */
export function generateFailureNotification(
  event: FailureEvent,
  failure: ParsedFailure,
  errorContext?: string
): Notification {
  const themedPhrase = getRandomPhrase(FAILURE_PHRASES);

  const message = `${themedPhrase}. ${event.workflowName} in ${event.repository} could not be resurrected.`;

  return {
    type: 'resurrection_failure',
    eventId: event.id,
    message,
    details: {
      repository: event.repository,
      workflowName: event.workflowName,
      failureType: failure.failureType,
      errorMessage: errorContext || failure.errorMessage,
    },
    timestamp: new Date(),
  };
}

/**
 * Generate progress notification during fix generation
 * Requirements: 10.3
 */
export function generateProgressNotification(
  eventId: string,
  stage: string,
  percentComplete: number,
  currentStep: string
): Notification {
  const message = `Resurrection in progress: ${stage} (${percentComplete}% complete)`;

  return {
    type: 'progress',
    eventId,
    message,
    details: {
      stage,
      percentComplete,
      currentStep,
    },
    timestamp: new Date(),
  };
}

/**
 * Emit success notification
 * Requirements: 10.1
 */
export function emitSuccessNotification(
  event: FailureEvent,
  failure: ParsedFailure,
  fix: GeneratedFix,
  pr: PullRequest
): void {
  const notification = generateSuccessNotification(event, failure, fix, pr);

  // Emit via WebSocket for real-time updates
  statusUpdateEmitter.emitStatusUpdate({
    type: 'resurrected',
    eventId: event.id,
    data: {
      success: true,
      notification,
    },
  });

  console.log(`✨ ${notification.message}`);
}

/**
 * Emit failure notification
 * Requirements: 10.4
 */
export function emitFailureNotification(
  event: FailureEvent,
  failure: ParsedFailure,
  errorContext?: string
): void {
  const notification = generateFailureNotification(event, failure, errorContext);

  // Emit via WebSocket for real-time updates
  statusUpdateEmitter.emitStatusUpdate({
    type: 'resurrected',
    eventId: event.id,
    data: {
      success: false,
      notification,
    },
  });

  console.log(`💀 ${notification.message}`);
}

/**
 * Emit progress notification
 * Requirements: 10.3
 */
export function emitProgressNotification(
  eventId: string,
  stage: string,
  percentComplete: number,
  currentStep: string
): void {
  const notification = generateProgressNotification(
    eventId,
    stage,
    percentComplete,
    currentStep
  );

  // Emit via WebSocket for real-time updates
  statusUpdateEmitter.emitStatusUpdate({
    type: 'fix_generated',
    eventId,
    data: {
      progress: true,
      notification,
    },
  });

  console.log(`🔮 ${notification.message}: ${currentStep}`);
}

/**
 * Progress tracker for fix generation
 * Emits progress events at various stages
 * Requirements: 10.3
 */
export class ProgressTracker {
  private eventId: string;
  private totalSteps: number;
  private currentStepIndex: number = 0;

  constructor(eventId: string, totalSteps: number) {
    this.eventId = eventId;
    this.totalSteps = totalSteps;
  }

  /**
   * Update progress to next step
   * Requirements: 10.3
   */
  nextStep(stepName: string): void {
    this.currentStepIndex++;
    const percentComplete = Math.round(
      (this.currentStepIndex / this.totalSteps) * 100
    );

    emitProgressNotification(
      this.eventId,
      'Fix Generation',
      percentComplete,
      stepName
    );
  }

  /**
   * Mark as complete
   */
  complete(): void {
    emitProgressNotification(
      this.eventId,
      'Fix Generation',
      100,
      'Complete'
    );
  }
}
