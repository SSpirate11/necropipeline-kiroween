/**
 * Retry Utilities with Exponential Backoff
 * 
 * Provides retry logic with exponential backoff and jitter
 * to prevent thundering herd problems.
 * 
 * Requirements: 8.4
 */

import { logError } from './logging.js';

/**
 * Options for retry behavior
 */
export interface RetryOptions {
  /** Initial delay in milliseconds (default: 1000) */
  initialDelay?: number;
  /** Multiplier for exponential backoff (default: 2) */
  multiplier?: number;
  /** Maximum number of retries (default: 5) */
  maxRetries?: number;
  /** Maximum jitter in milliseconds (default: 500) */
  maxJitter?: number;
  /** Operation name for logging */
  operationName?: string;
  /** Event ID for logging */
  eventId?: string;
}

/**
 * Calculate delay with exponential backoff and jitter
 * Requirements: 8.4
 */
function calculateDelay(
  attempt: number,
  initialDelay: number,
  multiplier: number,
  maxJitter: number
): number {
  // Exponential backoff: initialDelay * (multiplier ^ attempt)
  const exponentialDelay = initialDelay * Math.pow(multiplier, attempt);
  
  // Add random jitter (0 to maxJitter ms) to prevent thundering herd
  const jitter = Math.random() * maxJitter;
  
  return exponentialDelay + jitter;
}

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff and jitter
 * 
 * Requirements: 8.4
 * - Initial delay: 1s
 * - Multiply by 2 each retry
 * - Max 5 retries
 * - Add jitter (random 0-500ms)
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    initialDelay = 1000,
    multiplier = 2,
    maxRetries = 5,
    maxJitter = 500,
    operationName = 'operation',
    eventId,
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // If this was the last attempt, don't retry
      if (attempt === maxRetries) {
        logError(lastError, {
          eventId,
          timestamp: new Date(),
          operation: `${operationName} (final attempt)`,
          metadata: {
            attempt: attempt + 1,
            maxRetries: maxRetries + 1,
          },
        });
        break;
      }

      // Calculate delay for next attempt
      const delay = calculateDelay(attempt, initialDelay, multiplier, maxJitter);

      logError(lastError, {
        eventId,
        timestamp: new Date(),
        operation: `${operationName} (attempt ${attempt + 1}/${maxRetries + 1})`,
        metadata: {
          attempt: attempt + 1,
          nextRetryIn: delay,
        },
      });

      // Wait before retrying
      await sleep(delay);
    }
  }

  // All retries exhausted
  throw lastError || new Error('Retry failed with unknown error');
}
