/**
 * Orchestrator with Resilience
 * 
 * Example implementation showing how to use error isolation,
 * retry logic, circuit breakers, and dead letter queue together.
 * 
 * Requirements: 8.3, 8.4
 */

import type { FailureEvent, ParsedFailure, GeneratedFix, PullRequest } from '../types/index.js';
import { withErrorIsolation, processEventsWithIsolation } from './error-isolation.js';
import { retryWithBackoff } from './retry.js';
import { CircuitBreaker } from './circuit-breaker.js';
import { DeadLetterQueue } from './dead-letter-queue.js';

/**
 * Processing pipeline components
 */
export interface PipelineComponents {
  parser: {
    parseLogs: (event: FailureEvent) => Promise<ParsedFailure>;
  };
  generator: {
    generateFix: (failure: ParsedFailure) => Promise<GeneratedFix>;
  };
  automator: {
    createResurrectionPR: (fix: GeneratedFix, event: FailureEvent) => Promise<PullRequest>;
  };
}

/**
 * Resilient Pipeline Orchestrator
 * 
 * Processes failure events with full error handling and resilience:
 * - Error isolation: failures don't stop subsequent events
 * - Retry logic: transient failures are retried with backoff
 * - Circuit breakers: protect external services
 * - Dead letter queue: persistent failures are quarantined
 */
export class ResilientOrchestrator {
  private components: PipelineComponents;
  private githubCircuitBreaker: CircuitBreaker;
  private aiCircuitBreaker: CircuitBreaker;
  private dlq: DeadLetterQueue;

  constructor(components: PipelineComponents) {
    this.components = components;
    
    // Create circuit breakers for external services
    this.githubCircuitBreaker = new CircuitBreaker({
      serviceName: 'GitHub API',
      failureThreshold: 5,
      recoveryTimeout: 60000,
      successThreshold: 3,
    });

    this.aiCircuitBreaker = new CircuitBreaker({
      serviceName: 'AI Service',
      failureThreshold: 5,
      recoveryTimeout: 60000,
      successThreshold: 3,
    });

    this.dlq = new DeadLetterQueue();
  }

  /**
   * Process a single failure event with full resilience
   * Requirements: 8.3, 8.4
   */
  async processEvent(event: FailureEvent): Promise<void> {
    try {
      // Step 1: Parse logs with retry and circuit breaker
      const parsedFailure = await this.parseLogsWithResilience(event);
      if (!parsedFailure) {
        throw new Error('Failed to parse logs');
      }

      // Step 2: Generate fix with retry and circuit breaker
      const generatedFix = await this.generateFixWithResilience(parsedFailure);
      if (!generatedFix) {
        throw new Error('Failed to generate fix');
      }

      // Step 3: Create PR with retry and circuit breaker
      await this.createPRWithResilience(generatedFix, event);

    } catch (error) {
      // Track failure and potentially move to DLQ
      const shouldMoveToDLQ = await this.dlq.trackFailure(
        event,
        error instanceof Error ? error : new Error(String(error))
      );

      if (shouldMoveToDLQ) {
        console.log(`Event ${event.id} moved to Dead Letter Queue`);
      } else {
        console.log(`Event ${event.id} failed but will be retried later`);
      }

      throw error;
    }
  }

  /**
   * Process multiple events with error isolation
   * Requirements: 8.3
   */
  async processEvents(events: FailureEvent[]): Promise<void> {
    const results = await processEventsWithIsolation(
      events,
      (event) => this.processEvent(event),
      (event) => event.id,
      'Process failure event'
    );

    // Log summary
    const successful = results.filter(r => r.error === null).length;
    const failed = results.filter(r => r.error !== null).length;
    
    console.log(
      `Processed ${events.length} events: ${successful} successful, ${failed} failed`
    );
  }

  /**
   * Parse logs with retry and circuit breaker
   */
  private async parseLogsWithResilience(
    event: FailureEvent
  ): Promise<ParsedFailure | null> {
    return withErrorIsolation(
      async () => {
        return await retryWithBackoff(
          async () => {
            return await this.githubCircuitBreaker.execute(async () => {
              return await this.components.parser.parseLogs(event);
            });
          },
          {
            operationName: 'Parse logs',
            eventId: event.id,
            maxRetries: 5,
          }
        );
      },
      {
        eventId: event.id,
        operation: 'Parse logs with resilience',
      }
    );
  }

  /**
   * Generate fix with retry and circuit breaker
   */
  private async generateFixWithResilience(
    failure: ParsedFailure
  ): Promise<GeneratedFix | null> {
    return withErrorIsolation(
      async () => {
        return await retryWithBackoff(
          async () => {
            return await this.aiCircuitBreaker.execute(async () => {
              return await this.components.generator.generateFix(failure);
            });
          },
          {
            operationName: 'Generate fix',
            eventId: failure.eventId,
            maxRetries: 3, // Fewer retries for AI since it's expensive
          }
        );
      },
      {
        eventId: failure.eventId,
        operation: 'Generate fix with resilience',
      }
    );
  }

  /**
   * Create PR with retry and circuit breaker
   */
  private async createPRWithResilience(
    fix: GeneratedFix,
    event: FailureEvent
  ): Promise<PullRequest | null> {
    return withErrorIsolation(
      async () => {
        return await retryWithBackoff(
          async () => {
            return await this.githubCircuitBreaker.execute(async () => {
              return await this.components.automator.createResurrectionPR(fix, event);
            });
          },
          {
            operationName: 'Create PR',
            eventId: event.id,
            maxRetries: 5,
          }
        );
      },
      {
        eventId: event.id,
        operation: 'Create PR with resilience',
      }
    );
  }

  /**
   * Get DLQ statistics
   */
  getDLQStats(): { size: number; entries: any[] } {
    return {
      size: this.dlq.getDLQSize(),
      entries: this.dlq.getDLQEntries(),
    };
  }

  /**
   * Retry an event from the DLQ
   */
  async retryFromDLQ(dlqId: string): Promise<void> {
    const event = await this.dlq.retryFromDLQ(dlqId);
    if (event) {
      await this.processEvent(event);
    }
  }

  /**
   * Get circuit breaker states
   */
  getCircuitBreakerStates(): {
    github: string;
    ai: string;
  } {
    return {
      github: this.githubCircuitBreaker.getState(),
      ai: this.aiCircuitBreaker.getState(),
    };
  }
}
