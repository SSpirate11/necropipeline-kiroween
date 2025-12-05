import { getDatabase } from './database.js';
import type { ParsedFailure, AffectedFile } from '../types/index.js';
import { randomUUID } from 'crypto';

/**
 * Save a parsed failure to the database
 */
export function saveParsedFailure(failure: ParsedFailure): { id: string } & ParsedFailure {
  const db = getDatabase();
  const id = randomUUID();
  
  // Insert parsed failure
  const stmt = db.prepare(`
    INSERT INTO parsed_failures (id, event_id, repository, failure_type, error_message, stack_trace, context)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    failure.eventId,
    failure.repository || null,
    failure.failureType,
    failure.errorMessage,
    failure.stackTrace || null,
    JSON.stringify(failure.context || {})
  );
  
  // Insert affected files
  if (failure.affectedFiles.length > 0) {
    const fileStmt = db.prepare(`
      INSERT INTO affected_files (id, parsed_failure_id, file_path, line_number, snippet)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    for (const file of failure.affectedFiles) {
      fileStmt.run(
        randomUUID(),
        id,
        file.path,
        file.lineNumber || null,
        file.snippet || null
      );
    }
  }
  
  return {
    id,
    ...failure
  };
}

/**
 * Retrieve a parsed failure by ID
 */
export function getParsedFailure(id: string): ({ id: string } & ParsedFailure) | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, event_id, repository, failure_type, error_message, stack_trace, context
    FROM parsed_failures
    WHERE id = ?
  `);
  
  const row = stmt.get(id) as any;
  
  if (!row) {
    return null;
  }
  
  // Get affected files
  const filesStmt = db.prepare(`
    SELECT file_path, line_number, snippet
    FROM affected_files
    WHERE parsed_failure_id = ?
  `);
  
  const fileRows = filesStmt.all(id) as any[];
  
  const affectedFiles: AffectedFile[] = fileRows.map(file => ({
    path: file.file_path,
    lineNumber: file.line_number,
    snippet: file.snippet
  }));
  
  return {
    id: row.id,
    eventId: row.event_id,
    repository: row.repository,
    failureType: row.failure_type,
    errorMessage: row.error_message,
    stackTrace: row.stack_trace,
    context: row.context,
    affectedFiles
  };
}

/**
 * Retrieve a parsed failure by event ID
 */
export function getParsedFailureByEventId(eventId: string): ({ id: string } & ParsedFailure) | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, event_id, repository, failure_type, error_message, stack_trace, context
    FROM parsed_failures
    WHERE event_id = ?
  `);
  
  const row = stmt.get(eventId) as any;
  
  if (!row) {
    return null;
  }
  
  // Get affected files
  const filesStmt = db.prepare(`
    SELECT file_path, line_number, snippet
    FROM affected_files
    WHERE parsed_failure_id = ?
  `);
  
  const fileRows = filesStmt.all(row.id) as any[];
  
  const affectedFiles: AffectedFile[] = fileRows.map(file => ({
    path: file.file_path,
    lineNumber: file.line_number,
    snippet: file.snippet
  }));
  
  return {
    id: row.id,
    eventId: row.event_id,
    repository: row.repository,
    failureType: row.failure_type,
    errorMessage: row.error_message,
    stackTrace: row.stack_trace,
    context: row.context,
    affectedFiles
  };
}

/**
 * Get all parsed failures by failure type
 */
export function getParsedFailuresByType(failureType: string): ({ id: string } & ParsedFailure)[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, event_id, failure_type, error_message, stack_trace, context
    FROM parsed_failures
    WHERE failure_type = ?
  `);
  
  const rows = stmt.all(failureType) as any[];
  
  return rows.map(row => {
    // Get affected files for each failure
    const filesStmt = db.prepare(`
      SELECT file_path, line_number, snippet
      FROM affected_files
      WHERE parsed_failure_id = ?
    `);
    
    const fileRows = filesStmt.all(row.id) as any[];
    
    const affectedFiles: AffectedFile[] = fileRows.map(file => ({
      path: file.file_path,
      lineNumber: file.line_number,
      snippet: file.snippet
    }));
    
    return {
      id: row.id,
      eventId: row.event_id,
      failureType: row.failure_type,
      errorMessage: row.error_message,
      stackTrace: row.stack_trace,
      context: row.context,
      affectedFiles
    };
  });
}

/**
 * Get historical failures for pattern detection
 * Requirements: 12.4
 */
export function getHistoricalFailuresForPattern(
  failureType: string,
  errorMessage: string,
  limit: number = 10
): ParsedFailure[] {
  const db = getDatabase();
  
  // Get failures with the same type and similar error message
  const stmt = db.prepare(`
    SELECT id, event_id, failure_type, error_message, stack_trace, context
    FROM parsed_failures
    WHERE failure_type = ? AND error_message = ?
    ORDER BY created_at DESC
    LIMIT ?
  `);
  
  const rows = stmt.all(failureType, errorMessage, limit) as any[];
  
  return rows.map(row => {
    // Get affected files for each failure
    const filesStmt = db.prepare(`
      SELECT file_path, line_number, snippet
      FROM affected_files
      WHERE parsed_failure_id = ?
    `);
    
    const fileRows = filesStmt.all(row.id) as any[];
    
    const affectedFiles: AffectedFile[] = fileRows.map(file => ({
      path: file.file_path,
      lineNumber: file.line_number,
      snippet: file.snippet
    }));
    
    return {
      eventId: row.event_id,
      failureType: row.failure_type,
      errorMessage: row.error_message,
      stackTrace: row.stack_trace,
      context: row.context,
      affectedFiles
    };
  });
}

/**
 * Delete a parsed failure by ID
 */
export function deleteParsedFailure(id: string): void {
  const db = getDatabase();
  
  // Delete affected files first (foreign key constraint)
  const deleteFilesStmt = db.prepare(`
    DELETE FROM affected_files
    WHERE parsed_failure_id = ?
  `);
  deleteFilesStmt.run(id);
  
  // Delete parsed failure
  const stmt = db.prepare(`
    DELETE FROM parsed_failures
    WHERE id = ?
  `);
  
  stmt.run(id);
}
