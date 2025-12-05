/**
 * Error Logging Utilities
 * 
 * Provides structured error logging with full context.
 * Requirements: 8.3
 */

/**
 * Error context for logging
 */
export interface ErrorContext {
  eventId?: string;
  timestamp: Date;
  operation?: string;
  metadata?: Record<string, any>;
}

/**
 * Log an error with full context
 * Requirements: 8.3
 */
export function logError(error: Error, context: ErrorContext): void {
  const logEntry = {
    level: 'error',
    message: error.message,
    stack: error.stack,
    eventId: context.eventId,
    timestamp: context.timestamp.toISOString(),
    operation: context.operation,
    metadata: context.metadata,
  };

  // In production, this would integrate with a logging service
  // For now, we'll use console.error with structured output
  console.error(JSON.stringify(logEntry, null, 2));
}
