import { getDatabase } from './database.js';
import type { FailureEvent } from '../types/index.js';
import { randomUUID } from 'crypto';

/**
 * Save a failure event to the database
 */
export function saveFailureEvent(event: Omit<FailureEvent, 'id'>): FailureEvent {
  const db = getDatabase();
  const id = randomUUID();
  
  const stmt = db.prepare(`
    INSERT INTO failure_events (id, repository, workflow_name, run_id, commit_sha, failure_time, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    event.repository,
    event.workflowName,
    event.runId,
    event.commitSha,
    event.failureTime.toISOString(),
    event.status
  );
  
  return {
    id,
    ...event
  };
}

/**
 * Retrieve a failure event by ID
 */
export function getFailureEvent(id: string): FailureEvent | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    WHERE id = ?
  `);
  
  const row = stmt.get(id) as any;
  
  if (!row) {
    return null;
  }
  
  return {
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  };
}

/**
 * Update a failure event's status
 */
export function updateFailureEventStatus(id: string, status: FailureEvent['status']): void {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    UPDATE failure_events
    SET status = ?
    WHERE id = ?
  `);
  
  stmt.run(status, id);
}

/**
 * Query failure events by date range
 */
export function getFailureEventsByDateRange(startDate: Date, endDate: Date): FailureEvent[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    WHERE failure_time >= ? AND failure_time <= ?
    ORDER BY failure_time DESC
  `);
  
  const rows = stmt.all(startDate.toISOString(), endDate.toISOString()) as any[];
  
  return rows.map(row => ({
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  }));
}

/**
 * Query failure events by repository
 */
export function getFailureEventsByRepository(repository: string): FailureEvent[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    WHERE repository = ?
    ORDER BY failure_time DESC
  `);
  
  const rows = stmt.all(repository) as any[];
  
  return rows.map(row => ({
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  }));
}

/**
 * Query failure events by status
 */
export function getFailureEventsByStatus(status: FailureEvent['status']): FailureEvent[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    WHERE status = ?
    ORDER BY failure_time DESC
  `);
  
  const rows = stmt.all(status) as any[];
  
  return rows.map(row => ({
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  }));
}

/**
 * Get all failure events
 */
export function getAllFailureEvents(): FailureEvent[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    ORDER BY failure_time DESC
  `);
  
  const rows = stmt.all() as any[];
  
  return rows.map(row => ({
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  }));
}

/**
 * Delete a failure event by ID
 */
export function deleteFailureEvent(id: string): void {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    DELETE FROM failure_events
    WHERE id = ?
  `);
  
  stmt.run(id);
}

/**
 * Get a failure event by workflow run ID
 * Used to prevent duplicate processing of the same workflow run
 */
export function getFailureEventByRunId(runId: number): FailureEvent | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, repository, workflow_name, run_id, commit_sha, failure_time, status
    FROM failure_events
    WHERE run_id = ?
    LIMIT 1
  `);
  
  const row = stmt.get(runId) as any;
  
  if (!row) {
    return null;
  }
  
  return {
    id: row.id,
    repository: row.repository,
    workflowName: row.workflow_name,
    runId: row.run_id,
    commitSha: row.commit_sha,
    failureTime: new Date(row.failure_time),
    status: row.status
  };
}
