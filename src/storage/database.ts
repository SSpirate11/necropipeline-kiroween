import Database from 'better-sqlite3';
import { join } from 'path';
import { mkdirSync } from 'fs';

let db: Database.Database | null = null;

/**
 * Initialize the database connection and create tables if they don't exist
 */
export function initializeDatabase(dbPath?: string): Database.Database {
  const path = dbPath || process.env.DATABASE_PATH || join(process.cwd(), 'data', 'necropipeline.db');
  
  // Ensure directory exists
  const dir = join(path, '..');
  try {
    mkdirSync(dir, { recursive: true });
  } catch (err) {
    // Directory might already exist
  }
  
  db = new Database(path);
  
  // Enable foreign keys
  db.pragma('foreign_keys = ON');
  
  // Create tables
  createTables(db);
  
  return db;
}

/**
 * Get the current database connection
 */
export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Create all database tables
 */
function createTables(database: Database.Database): void {
  // Failure events table
  database.exec(`
    CREATE TABLE IF NOT EXISTS failure_events (
      id TEXT PRIMARY KEY,
      repository TEXT NOT NULL,
      workflow_name TEXT NOT NULL,
      run_id INTEGER NOT NULL,
      commit_sha TEXT NOT NULL,
      failure_time DATETIME NOT NULL,
      status TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Parsed failures table
  database.exec(`
    CREATE TABLE IF NOT EXISTS parsed_failures (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      repository TEXT,
      failure_type TEXT NOT NULL,
      error_message TEXT NOT NULL,
      stack_trace TEXT,
      context TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES failure_events(id)
    )
  `);

  // Affected files table
  database.exec(`
    CREATE TABLE IF NOT EXISTS affected_files (
      id TEXT PRIMARY KEY,
      parsed_failure_id TEXT NOT NULL,
      file_path TEXT NOT NULL,
      line_number INTEGER,
      snippet TEXT,
      FOREIGN KEY (parsed_failure_id) REFERENCES parsed_failures(id)
    )
  `);

  // Generated fixes table
  database.exec(`
    CREATE TABLE IF NOT EXISTS generated_fixes (
      id TEXT PRIMARY KEY,
      failure_id TEXT NOT NULL,
      explanation TEXT NOT NULL,
      confidence_score REAL NOT NULL,
      ai_prompt TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (failure_id) REFERENCES parsed_failures(id)
    )
  `);

  // File patches table
  database.exec(`
    CREATE TABLE IF NOT EXISTS file_patches (
      id TEXT PRIMARY KEY,
      fix_id TEXT NOT NULL,
      file_path TEXT NOT NULL,
      old_content TEXT NOT NULL,
      new_content TEXT NOT NULL,
      diff_preview TEXT NOT NULL,
      FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
    )
  `);

  // Pull requests table
  database.exec(`
    CREATE TABLE IF NOT EXISTS pull_requests (
      id TEXT PRIMARY KEY,
      fix_id TEXT NOT NULL,
      url TEXT NOT NULL,
      pr_number INTEGER NOT NULL,
      branch_name TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
    )
  `);

  // Fix outcomes table (for learning)
  database.exec(`
    CREATE TABLE IF NOT EXISTS fix_outcomes (
      id TEXT PRIMARY KEY,
      fix_id TEXT NOT NULL,
      success BOOLEAN NOT NULL,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
    )
  `);

  // Fix patterns table (for learning)
  database.exec(`
    CREATE TABLE IF NOT EXISTS fix_patterns (
      id TEXT PRIMARY KEY,
      failure_pattern TEXT NOT NULL,
      fix_pattern TEXT NOT NULL,
      success_count INTEGER DEFAULT 0,
      failure_count INTEGER DEFAULT 0,
      last_used DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Event failures tracking table (for DLQ)
  database.exec(`
    CREATE TABLE IF NOT EXISTS event_failures (
      event_id TEXT PRIMARY KEY,
      failure_count INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      last_attempt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Dead letter queue table
  database.exec(`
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

  // Create indexes for common queries
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_failure_events_repository ON failure_events(repository);
    CREATE INDEX IF NOT EXISTS idx_failure_events_status ON failure_events(status);
    CREATE INDEX IF NOT EXISTS idx_failure_events_run_id ON failure_events(run_id);
    CREATE INDEX IF NOT EXISTS idx_failure_events_failure_time ON failure_events(failure_time);
    CREATE INDEX IF NOT EXISTS idx_failure_events_repo_time ON failure_events(repository, failure_time);
    CREATE INDEX IF NOT EXISTS idx_parsed_failures_event_id ON parsed_failures(event_id);
    CREATE INDEX IF NOT EXISTS idx_parsed_failures_failure_type ON parsed_failures(failure_type);
    CREATE INDEX IF NOT EXISTS idx_affected_files_parsed_failure_id ON affected_files(parsed_failure_id);
    CREATE INDEX IF NOT EXISTS idx_generated_fixes_failure_id ON generated_fixes(failure_id);
    CREATE INDEX IF NOT EXISTS idx_file_patches_fix_id ON file_patches(fix_id);
    CREATE INDEX IF NOT EXISTS idx_pull_requests_fix_id ON pull_requests(fix_id);
    CREATE INDEX IF NOT EXISTS idx_fix_outcomes_fix_id ON fix_outcomes(fix_id);
    CREATE INDEX IF NOT EXISTS idx_fix_patterns_failure_pattern ON fix_patterns(failure_pattern);
    CREATE INDEX IF NOT EXISTS idx_event_failures_event_id ON event_failures(event_id);
    CREATE INDEX IF NOT EXISTS idx_dead_letter_queue_event_id ON dead_letter_queue(event_id);
  `);
}
