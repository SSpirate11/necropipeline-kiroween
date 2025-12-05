/**
 * Circuit Breaker Pattern Implementation
 * 
 * Prevents cascading failures by opening the circuit after
 * a threshold of failures, then testing recovery periodically.
 * 
 * Requirements: 8.4
 */

import { logError } from './logging.js';

/**
 * Circuit breaker states
 */
export enum CircuitBreakerState {
  CLOSED = 'closed',     // Normal operation
  OPEN = 'open',         // Circuit is open, requests fail fast
  HALF_OPEN = 'half_open' // Testing if service recovered
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerConfig {
  /** Number of failures before opening circuit (default: 5) */
  failureThreshold?: number;
  /** Time in ms before attempting recovery (default: 60000) */
  recoveryTimeout?: number;
  /** Number of successes needed to close from half-open (default: 3) */
  successThreshold?: number;
  /** Service name for logging */
  serviceName: string;
}

/**
 * Circuit Breaker implementation
 * 
 * Requirements: 8.4
 * - Open after 5 consecutive failures
 * - Half-open after 60 seconds
 * - Close after 3 consecutive successes in half-open state
 */
export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount: number = 0;
  private successCount: number = 0;
  private lastFailureTime: Date | null = null;
  private config: Required<CircuitBreakerConfig>;

  constructor(config: CircuitBreakerConfig) {
    this.config = {
      failureThreshold: config.failureThreshold ?? 5,
      recoveryTimeout: config.recoveryTimeout ?? 60000,
      successThreshold: config.successThreshold ?? 3,
      serviceName: config.serviceName,
    };
  }

  /**
   * Get current circuit state
   */
  getState(): CircuitBreakerState {
    // Check if we should transition from OPEN to HALF_OPEN
    if (
      this.state === CircuitBreakerState.OPEN &&
      this.lastFailureTime &&
      Date.now() - this.lastFailureTime.getTime() >= this.config.recoveryTimeout
    ) {
      this.transitionToHalfOpen();
    }

    return this.state;
  }

  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const currentState = this.getState();

    // If circuit is open, fail fast
    if (currentState === CircuitBreakerState.OPEN) {
      throw new Error(
        `Circuit breaker is OPEN for service: ${this.config.serviceName}`
      );
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  /**
   * Handle successful execution
   */
  private onSuccess(): void {
    this.failureCount = 0;

    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successCount++;

      // Close circuit after enough successes
      if (this.successCount >= this.config.successThreshold) {
        this.transitionToClosed();
      }
    }
  }

  /**
   * Handle failed execution
   */
  private onFailure(error: Error): void {
    this.failureCount++;
    this.lastFailureTime = new Date();
    this.successCount = 0;

    logError(error, {
      timestamp: new Date(),
      operation: `Circuit breaker failure for ${this.config.serviceName}`,
      metadata: {
        state: this.state,
        failureCount: this.failureCount,
        threshold: this.config.failureThreshold,
      },
    });

    // Open circuit if threshold reached
    if (
      this.state === CircuitBreakerState.CLOSED &&
      this.failureCount >= this.config.failureThreshold
    ) {
      this.transitionToOpen();
    } else if (this.state === CircuitBreakerState.HALF_OPEN) {
      // If we fail in half-open, go back to open
      this.transitionToOpen();
    }
  }

  /**
   * Transition to OPEN state
   */
  private transitionToOpen(): void {
    this.state = CircuitBreakerState.OPEN;
    console.log(
      `Circuit breaker OPENED for service: ${this.config.serviceName} ` +
      `(${this.failureCount} failures)`
    );
  }

  /**
   * Transition to HALF_OPEN state
   */
  private transitionToHalfOpen(): void {
    this.state = CircuitBreakerState.HALF_OPEN;
    this.successCount = 0;
    console.log(
      `Circuit breaker HALF_OPEN for service: ${this.config.serviceName} ` +
      `(testing recovery)`
    );
  }

  /**
   * Transition to CLOSED state
   */
  private transitionToClosed(): void {
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    console.log(
      `Circuit breaker CLOSED for service: ${this.config.serviceName} ` +
      `(service recovered)`
    );
  }

  /**
   * Reset the circuit breaker (for testing or manual intervention)
   */
  reset(): void {
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = null;
  }
}
