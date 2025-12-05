/**
 * Dead Letter Queue Implementation
 * 
 * Stores events that fail processing multiple times for manual review.
 * Requirements: 8.4
 */

import type { FailureEvent } from '../types/index.js';
import { getDatabase } from '../storage/database.js';
import { logError } from './logging.js';

/**
 * Dead letter queue entry
 */
export interface DeadLetterEntry {
  id: string;
  eventId: string;
  failureCount: number;
  lastError: string;
  lastAttempt: Date;
  originalEvent: FailureEvent;
}

/**
 * Dead Letter Queue for events that fail processing multiple times
 * 
 * Requirements: 8.4
 * - Events that fail 5 times move to DLQ
 */
export class DeadLetterQueue {
  private readonly MAX_FAILURES = 5;

  /**
   * Track a failure for an event
   * Returns true if event should be moved to DLQ
   */
  async trackFailure(
    event: FailureEvent,
    error: Error
  ): Promise<boolean> {
    const db = getDatabase();

    // Get current failure count
    const existing = db
      .prepare(
        `SELECT failure_count FROM event_failures 
         WHERE event_id = ?`
      )
      .get(event.id) as { failure_count: number } | undefined;

    const failureCount = (existing?.failure_count || 0) + 1;

    // Update or insert failure tracking
    db.prepare(
      `INSERT INTO event_failures (event_id, failure_count, last_error, last_attempt)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(event_id) DO UPDATE SET
         failure_count = ?,
         last_error = ?,
         last_attempt = ?`
    ).run(
      event.id,
      failureCount,
      error.message,
      new Date().toISOString(),
      failureCount,
      error.message,
      new Date().toISOString()
    );

    // If threshold reached, move to DLQ
    if (failureCount >= this.MAX_FAILURES) {
      await this.addToDLQ(event, error, failureCount);
      return true;
    }

    return false;
  }

  /**
   * Add an event to the dead letter queue
   */
  private async addToDLQ(
    event: FailureEvent,
    error: Error,
    failureCount: number
  ): Promise<void> {
    const db = getDatabase();

    db.prepare(
      `INSERT INTO dead_letter_queue (
        id, event_id, failure_count, last_error, last_attempt, original_event
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      `dlq-${event.id}`,
      event.id,
      failureCount,
      error.message,
      new Date().toISOString(),
      JSON.stringify(event)
    );

    logError(error, {
      eventId: event.id,
      timestamp: new Date(),
      operation: 'Move to Dead Letter Queue',
      metadata: {
        failureCount,
        maxFailures: this.MAX_FAILURES,
      },
    });

    console.log(
      `Event ${event.id} moved to Dead Letter Queue after ${failureCount} failures`
    );
  }

  /**
   * Get all entries in the dead letter queue
   */
  getDLQEntries(): DeadLetterEntry[] {
    const db = getDatabase();

    const rows = db
      .prepare(
        `SELECT id, event_id, failure_count, last_error, last_attempt, original_event
         FROM dead_letter_queue
         ORDER BY last_attempt DESC`
      )
      .all() as Array<{
        id: string;
        event_id: string;
        failure_count: number;
        last_error: string;
        last_attempt: string;
        original_event: string;
      }>;

    return rows.map(row => ({
      id: row.id,
      eventId: row.event_id,
      failureCount: row.failure_count,
      lastError: row.last_error,
      lastAttempt: new Date(row.last_attempt),
      originalEvent: JSON.parse(row.original_event) as FailureEvent,
    }));
  }

  /**
   * Get DLQ size
   */
  getDLQSize(): number {
    const db = getDatabase();
    const result = db
      .prepare('SELECT COUNT(*) as count FROM dead_letter_queue')
      .get() as { count: number };
    return result.count;
  }

  /**
   * Retry an event from the DLQ
   * Removes it from DLQ and resets failure count
   */
  async retryFromDLQ(dlqId: string): Promise<FailureEvent | null> {
    const db = getDatabase();

    // Get the entry
    const entry = db
      .prepare(
        `SELECT original_event FROM dead_letter_queue WHERE id = ?`
      )
      .get(dlqId) as { original_event: string } | undefined;

    if (!entry) {
      return null;
    }

    const event = JSON.parse(entry.original_event) as FailureEvent;

    // Remove from DLQ
    db.prepare('DELETE FROM dead_letter_queue WHERE id = ?').run(dlqId);

    // Reset failure count
    db.prepare('DELETE FROM event_failures WHERE event_id = ?').run(event.id);

    console.log(`Event ${event.id} removed from DLQ for retry`);

    return event;
  }

  /**
   * Clear the entire DLQ (use with caution)
   */
  clearDLQ(): void {
    const db = getDatabase();
    db.prepare('DELETE FROM dead_letter_queue').run();
    console.log('Dead Letter Queue cleared');
  }

  /**
   * Initialize DLQ tables if they don't exist
   */
  static initializeTables(): void {
    const db = getDatabase();

    // Table for tracking failure counts
    db.exec(`
      CREATE TABLE IF NOT EXISTS event_failures (
        event_id TEXT PRIMARY KEY,
        failure_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        last_attempt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table for dead letter queue
    db.exec(`
      CREATE TABLE IF NOT EXISTS dead_letter_queue (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        failure_count INTEGER NOT NULL,
        last_error TEXT NOT NULL,
        last_attempt DATETIME NOT NULL,
        original_event TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }
}
