# Resilience Module

This module provides comprehensive error handling and resilience features for the NecroPipeline system.

## Features

### 1. Error Isolation

Wraps event processing in try-catch blocks to isolate errors and continue processing subsequent events.

```typescript
import { withErrorIsolation, processEventsWithIsolation } from './resilience/index.js';

// Isolate a single operation
const result = await withErrorIsolation(
  async () => riskyOperation(),
  {
    eventId: 'event-123',
    operation: 'Process event',
  }
);

// Process multiple events with isolation
const results = await processEventsWithIsolation(
  events,
  async (event) => processEvent(event),
  (event) => event.id,
  'Batch processing'
);
```

**Requirements: 8.3**

### 2. Retry with Exponential Backoff

Automatically retries failed operations with exponential backoff and jitter to prevent thundering herd problems.

```typescript
import { retryWithBackoff } from './resilience/index.js';

const result = await retryWithBackoff(
  async () => fetchFromAPI(),
  {
    initialDelay: 1000,      // Start with 1 second
    multiplier: 2,           // Double each time
    maxRetries: 5,           // Try up to 5 times
    maxJitter: 500,          // Add 0-500ms random jitter
    operationName: 'Fetch data',
    eventId: 'event-123',
  }
);
```

**Configuration:**
- Initial delay: 1s
- Multiplier: 2 (exponential growth)
- Max retries: 5
- Jitter: 0-500ms (prevents thundering herd)

**Requirements: 8.4**

### 3. Circuit Breaker

Protects external services by opening the circuit after repeated failures, then testing recovery periodically.

```typescript
import { CircuitBreaker } from './resilience/index.js';

const breaker = new CircuitBreaker({
  serviceName: 'GitHub API',
  failureThreshold: 5,      // Open after 5 failures
  recoveryTimeout: 60000,   // Test recovery after 60s
  successThreshold: 3,      // Close after 3 successes
});

// Execute with circuit breaker protection
const result = await breaker.execute(async () => {
  return await githubAPI.call();
});

// Check circuit state
const state = breaker.getState(); // 'closed', 'open', or 'half_open'
```

**States:**
- **CLOSED**: Normal operation, requests pass through
- **OPEN**: Circuit is open, requests fail fast
- **HALF_OPEN**: Testing if service recovered

**Requirements: 8.4**

### 4. Dead Letter Queue

Stores events that fail processing multiple times for manual review and retry.

```typescript
import { DeadLetterQueue } from './resilience/index.js';

const dlq = new DeadLetterQueue();

// Track a failure
const shouldMoveToDLQ = await dlq.trackFailure(event, error);

if (shouldMoveToDLQ) {
  console.log('Event moved to DLQ after 5 failures');
}

// Get DLQ entries
const entries = dlq.getDLQEntries();

// Retry from DLQ
const event = await dlq.retryFromDLQ(dlqId);
```

**Configuration:**
- Max failures before DLQ: 5
- Automatic tracking and persistence
- Manual retry capability

**Requirements: 8.4**

### 5. Structured Logging

All errors are logged with full context including event ID, timestamp, and stack trace.

```typescript
import { logError } from './resilience/index.js';

logError(error, {
  eventId: 'event-123',
  timestamp: new Date(),
  operation: 'Process failure',
  metadata: {
    repository: 'owner/repo',
    runId: 12345,
  },
});
```

**Requirements: 8.3**

## Complete Example: Resilient Orchestrator

The `ResilientOrchestrator` combines all resilience features into a complete processing pipeline:

```typescript
import { ResilientOrchestrator } from './resilience/orchestrator.js';

const orchestrator = new ResilientOrchestrator({
  parser: logParser,
  generator: fixGenerator,
  automator: prAutomator,
});

// Process a single event with full resilience
await orchestrator.processEvent(failureEvent);

// Process multiple events with error isolation
await orchestrator.processEvents(failureEvents);

// Check system health
const circuitStates = orchestrator.getCircuitBreakerStates();
const dlqStats = orchestrator.getDLQStats();

// Retry from DLQ
await orchestrator.retryFromDLQ(dlqId);
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  Event Processing                        │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│              Error Isolation Layer                       │
│         (Catch errors, continue processing)              │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│                 Retry Layer                              │
│      (Exponential backoff + jitter)                      │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│             Circuit Breaker Layer                        │
│         (Protect external services)                      │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│          External Service Call                           │
│         (GitHub API, AI Service)                         │
└─────────────────────────────────────────────────────────┘
                 │
                 │ (On repeated failures)
                 ▼
┌─────────────────────────────────────────────────────────┐
│             Dead Letter Queue                            │
│      (Store for manual review)                           │
└─────────────────────────────────────────────────────────┘
```

## Testing

Comprehensive test suite covering all resilience features:

```bash
npm test -- src/resilience/resilience.test.ts
```

Tests include:
- Error isolation with multiple events
- Exponential backoff timing verification
- Circuit breaker state transitions
- Dead letter queue operations
- Integration scenarios

## Database Schema

The resilience module adds two tables to the database:

```sql
-- Track failure counts per event
CREATE TABLE event_failures (
  event_id TEXT PRIMARY KEY,
  failure_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  last_attempt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Dead letter queue for persistent failures
CREATE TABLE dead_letter_queue (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  failure_count INTEGER NOT NULL,
  last_error TEXT NOT NULL,
  last_attempt DATETIME NOT NULL,
  original_event TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Best Practices

1. **Always use error isolation** for batch processing to prevent one failure from stopping all processing
2. **Configure circuit breakers** for all external services (GitHub API, AI services)
3. **Monitor DLQ size** - growing DLQ indicates systemic issues
4. **Review DLQ entries** periodically and fix root causes
5. **Use appropriate retry counts** - fewer retries for expensive operations (AI), more for transient failures (network)
6. **Log all errors** with full context for debugging

## Performance Considerations

- **Retry delays**: Exponential backoff prevents overwhelming failing services
- **Jitter**: Random delays prevent thundering herd when multiple instances retry simultaneously
- **Circuit breakers**: Fail fast when services are down, reducing latency
- **Error isolation**: Parallel processing continues even when some events fail
- **DLQ**: Prevents infinite retry loops for permanently failing events
