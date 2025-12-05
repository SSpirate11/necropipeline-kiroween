/**
 * Error Isolation Utilities
 * 
 * Wraps event processing in try-catch blocks to isolate errors
 * and continue processing subsequent events.
 * 
 * Requirements: 8.3
 */

import { logError } from './logging.js';

/**
 * Wrap a function with error isolation
 * Errors are caught, logged, and don't propagate
 * 
 * Requirements: 8.3
 */
export async function withErrorIsolation<T>(
  fn: () => Promise<T>,
  context: {
    eventId?: string;
    operation: string;
    metadata?: Record<string, any>;
  }
): Promise<T | null> {
  try {
    return await fn();
  } catch (error) {
    logError(
      error instanceof Error ? error : new Error(String(error)),
      {
        eventId: context.eventId,
        timestamp: new Date(),
        operation: context.operation,
        metadata: context.metadata,
      }
    );
    return null;
  }
}

/**
 * Process multiple events with error isolation
 * If one event fails, subsequent events continue processing
 * 
 * Requirements: 8.3
 */
export async function processEventsWithIsolation<T, R>(
  events: T[],
  processor: (event: T) => Promise<R>,
  getEventId: (event: T) => string,
  operationName: string
): Promise<Array<{ event: T; result: R | null; error: Error | null }>> {
  const results: Array<{ event: T; result: R | null; error: Error | null }> = [];

  for (const event of events) {
    const eventId = getEventId(event);
    
    try {
      const result = await processor(event);
      results.push({ event, result, error: null });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      
      logError(err, {
        eventId,
        timestamp: new Date(),
        operation: operationName,
        metadata: { event },
      });
      
      results.push({ event, result: null, error: err });
    }
  }

  return results;
}
