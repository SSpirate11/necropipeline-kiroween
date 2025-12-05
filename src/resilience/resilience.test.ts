/**
 * Tests for Resilience Components
 * 
 * Tests error isolation, retry logic, circuit breakers, and dead letter queue.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { withErrorIsolation, processEventsWithIsolation } from './error-isolation.js';
import { retryWithBackoff } from './retry.js';
import { CircuitBreaker, CircuitBreakerState } from './circuit-breaker.js';
import { DeadLetterQueue } from './dead-letter-queue.js';
import type { FailureEvent } from '../types/index.js';
import { initializeDatabase, closeDatabase } from '../storage/database.js';
import { afterEach } from 'node:test';

describe('Error Isolation', () => {
  it('should catch errors and return null', async () => {
    const fn = async () => {
      throw new Error('Test error');
    };

    const result = await withErrorIsolation(fn, {
      operation: 'test operation',
    });

    expect(result).toBeNull();
  });

  it('should return result on success', async () => {
    const fn = async () => 'success';

    const result = await withErrorIsolation(fn, {
      operation: 'test operation',
    });

    expect(result).toBe('success');
  });

  it('should process all events even if some fail', async () => {
    const events = [1, 2, 3, 4, 5];
    const processor = async (n: number) => {
      if (n === 3) {
        throw new Error('Failed on 3');
      }
      return n * 2;
    };

    const results = await processEventsWithIsolation(
      events,
      processor,
      (n) => String(n),
      'test operation'
    );

    expect(results).toHaveLength(5);
    expect(results[0].result).toBe(2);
    expect(results[1].result).toBe(4);
    expect(results[2].result).toBeNull();
    expect(results[2].error).toBeTruthy();
    expect(results[3].result).toBe(8);
    expect(results[4].result).toBe(10);
  });
});

describe('Retry with Backoff', () => {
  it('should succeed on first try', async () => {
    const fn = vi.fn(async () => 'success');

    const result = await retryWithBackoff(fn, {
      maxRetries: 3,
      initialDelay: 10,
    });

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure and eventually succeed', async () => {
    let attempts = 0;
    const fn = vi.fn(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Not yet');
      }
      return 'success';
    });

    const result = await retryWithBackoff(fn, {
      maxRetries: 5,
      initialDelay: 10,
      maxJitter: 5,
    });

    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should throw after max retries', async () => {
    const fn = vi.fn(async () => {
      throw new Error('Always fails');
    });

    await expect(
      retryWithBackoff(fn, {
        maxRetries: 3,
        initialDelay: 10,
        maxJitter: 5,
      })
    ).rejects.toThrow('Always fails');

    expect(fn).toHaveBeenCalledTimes(4); // Initial + 3 retries
  });

  it('should apply exponential backoff', async () => {
    const delays: number[] = [];
    let lastTime = Date.now();
    let firstCall = true;

    const fn = vi.fn(async () => {
      const now = Date.now();
      if (!firstCall) {
        delays.push(now - lastTime);
      }
      firstCall = false;
      lastTime = now;
      throw new Error('Fail');
    });

    await expect(
      retryWithBackoff(fn, {
        maxRetries: 3,
        initialDelay: 100,
        multiplier: 2,
        maxJitter: 10,
      })
    ).rejects.toThrow();

    // Check that delays are increasing (exponential)
    // First delay should be ~100ms, second ~200ms, third ~400ms
    // (with jitter, so we check ranges)
    expect(delays.length).toBe(3);
    expect(delays[0]).toBeGreaterThanOrEqual(90);
    expect(delays[0]).toBeLessThanOrEqual(150);
    expect(delays[1]).toBeGreaterThanOrEqual(190);
    expect(delays[1]).toBeLessThanOrEqual(250);
    expect(delays[2]).toBeGreaterThanOrEqual(390);
    expect(delays[2]).toBeLessThanOrEqual(450);
  });
});

describe('Circuit Breaker', () => {
  let breaker: CircuitBreaker;

  beforeEach(() => {
    breaker = new CircuitBreaker({
      serviceName: 'test-service',
      failureThreshold: 3,
      recoveryTimeout: 100,
      successThreshold: 2,
    });
  });

  it('should start in CLOSED state', () => {
    expect(breaker.getState()).toBe(CircuitBreakerState.CLOSED);
  });

  it('should open after threshold failures', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Fail 3 times to reach threshold
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow('Fail');
    }

    expect(breaker.getState()).toBe(CircuitBreakerState.OPEN);
  });

  it('should fail fast when OPEN', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow();
    }

    // Now it should fail fast
    await expect(breaker.execute(fn)).rejects.toThrow('Circuit breaker is OPEN');
  });

  it('should transition to HALF_OPEN after recovery timeout', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow();
    }

    expect(breaker.getState()).toBe(CircuitBreakerState.OPEN);

    // Wait for recovery timeout
    await new Promise(resolve => setTimeout(resolve, 150));

    // Check state (should be HALF_OPEN)
    expect(breaker.getState()).toBe(CircuitBreakerState.HALF_OPEN);
  });

  it('should close after successful attempts in HALF_OPEN', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow();
    }

    // Wait for recovery
    await new Promise(resolve => setTimeout(resolve, 150));

    // Now succeed twice to close
    const successFn = async () => 'success';
    await breaker.execute(successFn);
    await breaker.execute(successFn);

    expect(breaker.getState()).toBe(CircuitBreakerState.CLOSED);
  });

  it('should reopen if failure occurs in HALF_OPEN', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow();
    }

    // Wait for recovery
    await new Promise(resolve => setTimeout(resolve, 150));

    expect(breaker.getState()).toBe(CircuitBreakerState.HALF_OPEN);

    // Fail again
    await expect(breaker.execute(fn)).rejects.toThrow('Fail');

    expect(breaker.getState()).toBe(CircuitBreakerState.OPEN);
  });

  it('should reset to CLOSED state', async () => {
    const fn = async () => {
      throw new Error('Fail');
    };

    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow();
    }

    expect(breaker.getState()).toBe(CircuitBreakerState.OPEN);

    // Reset
    breaker.reset();

    expect(breaker.getState()).toBe(CircuitBreakerState.CLOSED);
  });
});

describe('Dead Letter Queue', () => {
  let dlq: DeadLetterQueue;

  beforeEach(() => {
    initializeDatabase(':memory:');
    dlq = new DeadLetterQueue();
  });

  afterEach(() => {
    closeDatabase();
  });

  it('should track failures and move to DLQ after threshold', async () => {
    const event: FailureEvent = {
      id: 'test-event-1',
      repository: 'owner/repo',
      workflowName: 'CI',
      runId: 123,
      commitSha: 'abc123',
      failureTime: new Date(),
      status: 'pending',
    };

    // Fail 4 times - should not move to DLQ yet
    for (let i = 0; i < 4; i++) {
      const shouldMove = await dlq.trackFailure(event, new Error(`Failure ${i + 1}`));
      expect(shouldMove).toBe(false);
    }

    // 5th failure should move to DLQ
    const shouldMove = await dlq.trackFailure(event, new Error('Failure 5'));
    expect(shouldMove).toBe(true);

    // Check DLQ
    const entries = dlq.getDLQEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].eventId).toBe('test-event-1');
    expect(entries[0].failureCount).toBe(5);
  });

  it('should get DLQ size', async () => {
    const event1: FailureEvent = {
      id: 'test-event-1',
      repository: 'owner/repo',
      workflowName: 'CI',
      runId: 123,
      commitSha: 'abc123',
      failureTime: new Date(),
      status: 'pending',
    };

    const event2: FailureEvent = {
      id: 'test-event-2',
      repository: 'owner/repo',
      workflowName: 'CI',
      runId: 124,
      commitSha: 'def456',
      failureTime: new Date(),
      status: 'pending',
    };

    // Move both to DLQ
    for (let i = 0; i < 5; i++) {
      await dlq.trackFailure(event1, new Error('Fail'));
      await dlq.trackFailure(event2, new Error('Fail'));
    }

    expect(dlq.getDLQSize()).toBe(2);
  });

  it('should retry event from DLQ', async () => {
    const event: FailureEvent = {
      id: 'test-event-1',
      repository: 'owner/repo',
      workflowName: 'CI',
      runId: 123,
      commitSha: 'abc123',
      failureTime: new Date(),
      status: 'pending',
    };

    // Move to DLQ
    for (let i = 0; i < 5; i++) {
      await dlq.trackFailure(event, new Error('Fail'));
    }

    const entries = dlq.getDLQEntries();
    expect(entries).toHaveLength(1);

    // Retry from DLQ
    const retriedEvent = await dlq.retryFromDLQ(entries[0].id);
    expect(retriedEvent).toBeTruthy();
    expect(retriedEvent?.id).toBe('test-event-1');

    // Should be removed from DLQ
    expect(dlq.getDLQSize()).toBe(0);
  });

  it('should clear DLQ', async () => {
    const event: FailureEvent = {
      id: 'test-event-1',
      repository: 'owner/repo',
      workflowName: 'CI',
      runId: 123,
      commitSha: 'abc123',
      failureTime: new Date(),
      status: 'pending',
    };

    // Move to DLQ
    for (let i = 0; i < 5; i++) {
      await dlq.trackFailure(event, new Error('Fail'));
    }

    expect(dlq.getDLQSize()).toBe(1);

    dlq.clearDLQ();

    expect(dlq.getDLQSize()).toBe(0);
  });
});
