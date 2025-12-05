import { getDatabase } from './database.js';
import type { PullRequest } from '../types/index.js';
import { randomUUID } from 'crypto';

/**
 * Save a pull request to the database
 */
export function savePullRequest(pr: PullRequest & { fixId: string }): { id: string } & PullRequest & { fixId: string } {
  const db = getDatabase();
  const id = randomUUID();
  
  const stmt = db.prepare(`
    INSERT INTO pull_requests (id, fix_id, url, pr_number, branch_name, title, body)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    pr.fixId,
    pr.url,
    pr.number,
    pr.branchName,
    pr.title,
    pr.body
  );
  
  return {
    id,
    url: pr.url,
    number: pr.number,
    branchName: pr.branchName,
    title: pr.title,
    body: pr.body,
    fixId: pr.fixId
  };
}

/**
 * Retrieve a pull request by ID
 */
export function getPullRequest(id: string): ({ id: string } & PullRequest & { fixId: string }) | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, fix_id, url, pr_number, branch_name, title, body
    FROM pull_requests
    WHERE id = ?
  `);
  
  const row = stmt.get(id) as any;
  
  if (!row) {
    return null;
  }
  
  return {
    id: row.id,
    fixId: row.fix_id,
    url: row.url,
    number: row.pr_number,
    branchName: row.branch_name,
    title: row.title,
    body: row.body
  };
}

/**
 * Retrieve a pull request by fix ID
 */
export function getPullRequestByFixId(fixId: string): ({ id: string } & PullRequest & { fixId: string }) | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, fix_id, url, pr_number, branch_name, title, body
    FROM pull_requests
    WHERE fix_id = ?
  `);
  
  const row = stmt.get(fixId) as any;
  
  if (!row) {
    return null;
  }
  
  return {
    id: row.id,
    fixId: row.fix_id,
    url: row.url,
    number: row.pr_number,
    branchName: row.branch_name,
    title: row.title,
    body: row.body
  };
}

/**
 * Get all pull requests
 */
export function getAllPullRequests(): ({ id: string } & PullRequest & { fixId: string })[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, fix_id, url, pr_number, branch_name, title, body
    FROM pull_requests
  `);
  
  const rows = stmt.all() as any[];
  
  return rows.map(row => ({
    id: row.id,
    fixId: row.fix_id,
    url: row.url,
    number: row.pr_number,
    branchName: row.branch_name,
    title: row.title,
    body: row.body
  }));
}

/**
 * Delete a pull request by ID
 */
export function deletePullRequest(id: string): void {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    DELETE FROM pull_requests
    WHERE id = ?
  `);
  
  stmt.run(id);
}
