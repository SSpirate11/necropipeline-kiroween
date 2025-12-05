/**
 * Resilience and Error Handling Module
 * 
 * Provides utilities for error isolation, retry logic, circuit breakers,
 * and dead letter queue management.
 * 
 * Requirements: 8.3, 8.4
 */

export { withErrorIsolation, processEventsWithIsolation } from './error-isolation.js';
export { retryWithBackoff, type RetryOptions } from './retry.js';
export { CircuitBreaker, CircuitBreakerState } from './circuit-breaker.js';
export { DeadLetterQueue } from './dead-letter-queue.js';
export { logError } from './logging.js';
