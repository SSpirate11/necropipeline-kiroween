/**
 * Main Event Processing Orchestrator
 * 
 * Wires together the complete pipeline: monitor → parser → generator → automator
 * Handles event status tracking and coordinates all components
 * 
 * Requirements: 8.1, 8.2
 */

import type {
  FailureEvent,
  ParsedFailure,
  GeneratedFix,
  PullRequest,
  PipelineMonitor,
  LogParser,
  FixGenerator,
  PRAutomator,
} from './types/index.js';
import { updateFailureEventStatus, getFailureEventsByStatus } from './storage/index.js';
import { saveParsedFailure } from './storage/index.js';
import {
  emitParsingComplete,
  emitFixGenerated,
  emitPRCreated,
} from './dashboard/realtime.js';
import {
  emitSuccessNotification,
  emitFailureNotification,
  emitProgressNotification,
} from './notifications/index.js';
import { withErrorIsolation } from './resilience/error-isolation.js';
import { retryWithBackoff } from './resilience/retry.js';

/**
 * Orchestrator configuration
 */
export interface OrchestratorConfig {
  monitor: PipelineMonitor;
  parser: LogParser;
  generator: FixGenerator;
  automator: PRAutomator;
  processingIntervalMs?: number; // How often to check for pending events
}

/**
 * Main Event Processing Orchestrator
 * 
 * Coordinates the entire resurrection pipeline with status tracking
 * Requirements: 8.1, 8.2
 */
export class EventOrchestrator {
  private config: OrchestratorConfig;
  private isRunning: boolean = false;
  private processingTimer?: NodeJS.Timeout;

  constructor(config: OrchestratorConfig) {
    this.config = config;
  }

  /**
   * Start the orchestrator
   * Begins processing pending events
   * Requirements: 8.1
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Orchestrator already running');
      return;
    }

    this.isRunning = true;
    console.log('🚀 Event Orchestrator started');

    // Start processing loop
    const intervalMs = this.config.processingIntervalMs || 5000; // Default 5 seconds
    this.processingTimer = setInterval(() => {
      this.processNextBatch().catch((error) => {
        console.error('Error in processing loop:', error);
      });
    }, intervalMs);

    // Process immediately on start
    await this.processNextBatch();
  }

  /**
   * Stop the orchestrator
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.processingTimer) {
      clearInterval(this.processingTimer);
      this.processingTimer = undefined;
    }

    console.log('Event Orchestrator stopped');
  }

  /**
   * Process the next batch of pending events
   * Requirements: 8.2
   */
  private async processNextBatch(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    // Get pending events from the queue
    const pendingEvents = getFailureEventsByStatus('pending');

    if (pendingEvents.length === 0) {
      return;
    }

    console.log(`Processing ${pendingEvents.length} pending events`);

    // Process each event with error isolation
    // Requirements: 8.3 - Continue processing subsequent events on failure
    for (const event of pendingEvents) {
      await withErrorIsolation(
        async () => {
          await this.processEvent(event);
        },
        {
          eventId: event.id,
          operation: 'Process failure event',
        }
      );
    }
  }

  /**
   * Process a single failure event through the complete pipeline
   * Requirements: 8.2
   */
  async processEvent(event: FailureEvent): Promise<void> {
    console.log(`\n⚙️ Processing event ${event.id} for ${event.repository}`);

    try {
      // Stage 1: Parse logs
      // Update status: pending → parsing
      updateFailureEventStatus(event.id, 'parsing');
      emitProgressNotification(event.id, 'Parsing', 25, 'Analyzing failure logs');

      const parsedFailure = await this.parseLogsWithRetry(event);
      
      // Save parsed failure and get the ID
      const savedParsedFailure = saveParsedFailure(parsedFailure);
      
      // Emit parsing complete
      emitParsingComplete(event.id, {
        failureType: savedParsedFailure.failureType,
        errorMessage: savedParsedFailure.errorMessage,
      });

      // Stage 2: Generate fix
      // Update status: parsing → fixing
      updateFailureEventStatus(event.id, 'fixing');
      emitProgressNotification(event.id, 'Fixing', 50, 'Generating fix with AI');

      const generatedFix = await this.generateFixWithRetry(savedParsedFailure);
      
      // Emit fix generated
      emitFixGenerated(event.id, {
        confidenceScore: generatedFix.confidenceScore,
        patchCount: generatedFix.patches.length,
      });

      // Stage 3: Create PR
      // Update status: fixing → pr_created
      emitProgressNotification(event.id, 'Creating PR', 75, 'Submitting pull request');

      const pullRequest = await this.createPRWithRetry(generatedFix, event);
      
      // Update status: pr_created
      updateFailureEventStatus(event.id, 'pr_created');
      
      // Emit PR created
      emitPRCreated(event.id, {
        prUrl: pullRequest.url,
        prNumber: pullRequest.number,
      });

      // Stage 4: Mark as resurrected
      // Update status: pr_created → resurrected
      updateFailureEventStatus(event.id, 'resurrected');
      
      // Emit success notification
      emitSuccessNotification(event, parsedFailure, generatedFix, pullRequest);

      console.log(`✅ Successfully processed event ${event.id}`);
      console.log(`   PR created: ${pullRequest.url}`);

    } catch (error) {
      // Mark as failed
      updateFailureEventStatus(event.id, 'failed');
      
      // Try to get parsed failure for notification
      const parsedFailure = await this.tryGetParsedFailure(event);
      
      if (parsedFailure) {
        emitFailureNotification(
          event,
          parsedFailure,
          error instanceof Error ? error.message : String(error)
        );
      }

      console.error(`❌ Failed to process event ${event.id}:`, error);
      throw error;
    }
  }

  /**
   * Parse logs with retry logic
   * Requirements: 8.4
   */
  private async parseLogsWithRetry(event: FailureEvent): Promise<ParsedFailure> {
    return await retryWithBackoff(
      async () => {
        return await this.config.parser.parseLogs(event);
      },
      {
        operationName: 'Parse logs',
        eventId: event.id,
        maxRetries: 3,
      }
    );
  }

  /**
   * Generate fix with retry logic
   * Requirements: 8.4
   */
  private async generateFixWithRetry(failure: ParsedFailure): Promise<GeneratedFix> {
    return await retryWithBackoff(
      async () => {
        return await this.config.generator.generateFix(failure);
      },
      {
        operationName: 'Generate fix',
        eventId: failure.eventId,
        maxRetries: 3,
      }
    );
  }

  /**
   * Create PR with retry logic
   * Requirements: 8.4
   */
  private async createPRWithRetry(
    fix: GeneratedFix,
    event: FailureEvent
  ): Promise<PullRequest> {
    return await retryWithBackoff(
      async () => {
        return await this.config.automator.createResurrectionPR(fix, event);
      },
      {
        operationName: 'Create PR',
        eventId: event.id,
        maxRetries: 3,
      }
    );
  }

  /**
   * Try to get parsed failure for error notifications
   */
  private async tryGetParsedFailure(event: FailureEvent): Promise<ParsedFailure | null> {
    try {
      const { getParsedFailureByEventId } = await import('./storage/index.js');
      return getParsedFailureByEventId(event.id);
    } catch {
      // If we can't get parsed failure, create a minimal one
      return {
        eventId: event.id,
        failureType: 'unknown',
        errorMessage: 'Failed to parse logs',
        affectedFiles: [],
        context: '',
      };
    }
  }

  /**
   * Manually trigger processing of a specific event
   * Useful for retrying failed events
   */
  async processEventById(eventId: string): Promise<void> {
    const { getFailureEvent } = await import('./storage/index.js');
    const event = getFailureEvent(eventId);
    
    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    await this.processEvent(event);
  }

  /**
   * Get orchestrator status
   */
  getStatus(): { running: boolean; pendingCount: number } {
    const pendingEvents = getFailureEventsByStatus('pending');
    return {
      running: this.isRunning,
      pendingCount: pendingEvents.length,
    };
  }
}

/**
 * Create an orchestrator instance
 */
export function createOrchestrator(config: OrchestratorConfig): EventOrchestrator {
  return new EventOrchestrator(config);
}
