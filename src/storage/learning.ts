import { getDatabase } from './database.js';
import type { HistoricalFix, ParsedFailure, GeneratedFix } from '../types/index.js';
import { randomUUID } from 'crypto';
import { updateFailureEventStatus } from './failure-events.js';

/**
 * Calculate Levenshtein distance between two strings
 * Used for similarity matching of error messages
 */
function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = [];

  // Initialize matrix
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  // Fill matrix
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // deletion
        matrix[i][j - 1] + 1,      // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[len1][len2];
}

/**
 * Calculate similarity score between two strings (0-1, where 1 is identical)
 */
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1.0;
  if (str1.length === 0 && str2.length === 0) return 1.0;
  if (str1.length === 0 || str2.length === 0) return 0.0;

  const distance = levenshteinDistance(str1.toLowerCase(), str2.toLowerCase());
  const maxLength = Math.max(str1.length, str2.length);
  
  return 1 - (distance / maxLength);
}

/**
 * Extract key terms from error message for pattern matching
 */
function extractKeyTerms(errorMessage: string): string[] {
  // Remove common noise words and extract meaningful terms
  const noiseWords = new Set([
    'error', 'failed', 'failure', 'exception', 'warning', 'the', 'a', 'an',
    'is', 'was', 'are', 'were', 'at', 'in', 'on', 'for', 'to', 'of'
  ]);

  const terms = errorMessage
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(term => term.length > 2 && !noiseWords.has(term));

  return [...new Set(terms)]; // Remove duplicates
}

/**
 * Record a fix outcome (success or failure)
 * Requirements: 9.1
 */
export function recordFixOutcome(fixId: string, success: boolean): void {
  const db = getDatabase();
  const id = randomUUID();
  
  const stmt = db.prepare(`
    INSERT INTO fix_outcomes (id, fix_id, success)
    VALUES (?, ?, ?)
  `);
  
  stmt.run(id, fixId, success ? 1 : 0);
}

/**
 * Get fix outcome by fix ID
 */
export function getFixOutcome(fixId: string): { success: boolean; recordedAt: Date } | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT success, recorded_at
    FROM fix_outcomes
    WHERE fix_id = ?
  `);
  
  const row = stmt.get(fixId) as any;
  
  if (!row) {
    return null;
  }
  
  return {
    success: row.success === 1,
    recordedAt: new Date(row.recorded_at)
  };
}

/**
 * Save or update a fix pattern
 */
export function saveFixPattern(
  failurePattern: string,
  fixPattern: string,
  success: boolean
): void {
  const db = getDatabase();
  
  // Check if pattern already exists
  const checkStmt = db.prepare(`
    SELECT id, success_count, failure_count
    FROM fix_patterns
    WHERE failure_pattern = ? AND fix_pattern = ?
  `);
  
  const existing = checkStmt.get(failurePattern, fixPattern) as any;
  
  if (existing) {
    // Update existing pattern
    const updateStmt = db.prepare(`
      UPDATE fix_patterns
      SET success_count = ?,
          failure_count = ?,
          last_used = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    const newSuccessCount = existing.success_count + (success ? 1 : 0);
    const newFailureCount = existing.failure_count + (success ? 0 : 1);
    
    updateStmt.run(newSuccessCount, newFailureCount, existing.id);
  } else {
    // Insert new pattern
    const insertStmt = db.prepare(`
      INSERT INTO fix_patterns (id, failure_pattern, fix_pattern, success_count, failure_count)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    insertStmt.run(
      randomUUID(),
      failurePattern,
      fixPattern,
      success ? 1 : 0,
      success ? 0 : 1
    );
  }
}

/**
 * Get similar fix patterns based on failure pattern with advanced similarity matching
 * Requirements: 9.2
 */
export function getSimilarFixPatterns(failurePattern: string, limit: number = 10): HistoricalFix[] {
  const db = getDatabase();
  
  // Get all patterns from database
  const stmt = db.prepare(`
    SELECT failure_pattern, fix_pattern, success_count, failure_count, last_used
    FROM fix_patterns
  `);
  
  const rows = stmt.all() as any[];
  
  // Calculate similarity scores for each pattern
  const scoredPatterns = rows.map(row => {
    const similarity = calculateSimilarity(failurePattern, row.failure_pattern);
    const totalCount = row.success_count + row.failure_count;
    const successRate = totalCount > 0 ? row.success_count / totalCount : 0;
    
    return {
      failurePattern: row.failure_pattern,
      fixPattern: row.fix_pattern,
      successRate,
      usageCount: totalCount,
      similarity
    };
  });
  
  // Filter patterns with similarity > 0.3 (30% similar)
  const similarPatterns = scoredPatterns
    .filter(p => p.similarity > 0.3)
    .sort((a, b) => {
      // Sort by similarity first, then by success rate
      if (Math.abs(a.similarity - b.similarity) > 0.1) {
        return b.similarity - a.similarity;
      }
      return b.successRate - a.successRate;
    })
    .slice(0, limit);
  
  // Remove similarity score from return value
  return similarPatterns.map(({ similarity, ...rest }) => rest);
}

/**
 * Get similar fixes based on parsed failure with enhanced matching
 * Requirements: 9.2
 */
export function getSimilarFixesForFailure(failure: ParsedFailure, limit: number = 10): HistoricalFix[] {
  const db = getDatabase();
  
  // Get all patterns
  const stmt = db.prepare(`
    SELECT failure_pattern, fix_pattern, success_count, failure_count, last_used
    FROM fix_patterns
  `);
  
  const rows = stmt.all() as any[];
  
  // Extract key terms from the error message
  const keyTerms = extractKeyTerms(failure.errorMessage);
  
  // Score each pattern
  const scoredPatterns = rows.map(row => {
    // Check if failure types match
    const patternType = row.failure_pattern.split(':')[0];
    const typeMatch = patternType === failure.failureType ? 1.0 : 0.0;
    
    // Calculate message similarity
    const patternMessage = row.failure_pattern.split(':').slice(1).join(':');
    const messageSimilarity = calculateSimilarity(failure.errorMessage, patternMessage);
    
    // Check for key term overlap
    const patternTerms = extractKeyTerms(patternMessage);
    const termOverlap = keyTerms.filter(term => patternTerms.includes(term)).length;
    const termScore = keyTerms.length > 0 ? termOverlap / keyTerms.length : 0;
    
    // Combine scores (weighted)
    const combinedScore = (typeMatch * 0.4) + (messageSimilarity * 0.4) + (termScore * 0.2);
    
    const totalCount = row.success_count + row.failure_count;
    const successRate = totalCount > 0 ? row.success_count / totalCount : 0;
    
    return {
      failurePattern: row.failure_pattern,
      fixPattern: row.fix_pattern,
      successRate,
      usageCount: totalCount,
      score: combinedScore
    };
  });
  
  // Filter and sort by combined score
  const similarPatterns = scoredPatterns
    .filter(p => p.score > 0.3)
    .sort((a, b) => {
      // Sort by score first, then by success rate
      if (Math.abs(a.score - b.score) > 0.1) {
        return b.score - a.score;
      }
      return b.successRate - a.successRate;
    })
    .slice(0, limit);
  
  // Remove score from return value
  return similarPatterns.map(({ score, ...rest }) => rest);
}

/**
 * Get all fix patterns
 */
export function getAllFixPatterns(): HistoricalFix[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT failure_pattern, fix_pattern, success_count, failure_count
    FROM fix_patterns
    ORDER BY (success_count * 1.0 / (success_count + failure_count)) DESC
  `);
  
  const rows = stmt.all() as any[];
  
  return rows.map(row => {
    const totalCount = row.success_count + row.failure_count;
    const successRate = totalCount > 0 ? row.success_count / totalCount : 0;
    
    return {
      failurePattern: row.failure_pattern,
      fixPattern: row.fix_pattern,
      successRate,
      usageCount: totalCount
    };
  });
}

/**
 * Calculate confidence score for a failure type based on historical data
 * Requirements: 9.4
 * Handles edge cases: no history, all failures, division by zero
 */
export function calculateConfidenceScore(failureType: string): number {
  const db = getDatabase();
  
  // Get all patterns for this failure type
  // Support both old format (just type) and new format (type:message)
  const stmt = db.prepare(`
    SELECT success_count, failure_count
    FROM fix_patterns
    WHERE failure_pattern = ? OR failure_pattern LIKE ?
  `);
  
  const rows = stmt.all(failureType, `${failureType}:%`) as any[];
  
  // Edge case: no history
  if (rows.length === 0) {
    return 0.5; // Default confidence when no history
  }
  
  let totalSuccess = 0;
  let totalFailure = 0;
  
  for (const row of rows) {
    totalSuccess += row.success_count;
    totalFailure += row.failure_count;
  }
  
  const total = totalSuccess + totalFailure;
  
  // Edge case: division by zero (no attempts recorded)
  if (total === 0) {
    return 0.5;
  }
  
  // Edge case: all failures (totalSuccess = 0)
  // This will naturally return 0.0, which is correct
  
  // Calculate success rate: success_count / total_attempts
  return totalSuccess / total;
}

/**
 * Calculate confidence score for a specific parsed failure
 * Uses similar historical fixes to determine confidence
 * Requirements: 9.4
 */
export function calculateConfidenceScoreForFailure(failure: ParsedFailure): number {
  const similarFixes = getSimilarFixesForFailure(failure, 20);
  
  // Edge case: no similar fixes found
  if (similarFixes.length === 0) {
    return calculateConfidenceScore(failure.failureType);
  }
  
  // Calculate weighted average based on usage count
  let totalWeightedSuccess = 0;
  let totalWeight = 0;
  
  for (const fix of similarFixes) {
    const weight = fix.usageCount;
    totalWeightedSuccess += fix.successRate * weight;
    totalWeight += weight;
  }
  
  // Edge case: division by zero
  if (totalWeight === 0) {
    return 0.5;
  }
  
  return totalWeightedSuccess / totalWeight;
}

/**
 * Delete a fix pattern by ID
 */
export function deleteFixPattern(id: string): void {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    DELETE FROM fix_patterns
    WHERE id = ?
  `);
  
  stmt.run(id);
}

/**
 * Record a complete fix attempt with pattern learning
 * This combines recording the outcome and updating the pattern
 * Requirements: 9.1, 9.3
 */
export function recordFixAttempt(
  fix: GeneratedFix,
  failure: ParsedFailure,
  success: boolean
): void {
  // Record the outcome
  recordFixOutcome(fix.id, success);
  
  // Build failure pattern from type and error message
  const failurePattern = `${failure.failureType}:${failure.errorMessage}`;
  
  // Build fix pattern from patches (simplified representation)
  const fixPattern = fix.patches.length > 0
    ? fix.patches.map(p => `${p.path}:${p.diffPreview.substring(0, 100)}`).join('|')
    : 'no-patch';
  
  // Save or update the pattern
  saveFixPattern(failurePattern, fixPattern, success);
}

/**
 * Mark a fix as failed and update the failure event status
 * Requirements: 9.3
 */
export function markFixAsFailed(fixId: string, eventId: string): void {
  // Record the failed outcome
  recordFixOutcome(fixId, false);
  
  // Update the failure event status to 'failed'
  updateFailureEventStatus(eventId, 'failed');
}

/**
 * Mark a fix as successful and update the failure event status
 * Requirements: 9.1
 */
export function markFixAsSuccessful(fixId: string, eventId: string): void {
  // Record the successful outcome
  recordFixOutcome(fixId, true);
  
  // Update the failure event status to 'resurrected'
  updateFailureEventStatus(eventId, 'resurrected');
}

/**
 * Get statistics about learning system performance
 */
export function getLearningStatistics(): {
  totalPatterns: number;
  totalAttempts: number;
  overallSuccessRate: number;
  patternsByType: Record<string, { count: number; successRate: number }>;
} {
  const db = getDatabase();
  
  // Get overall statistics
  const overallStmt = db.prepare(`
    SELECT 
      COUNT(*) as total_patterns,
      SUM(success_count + failure_count) as total_attempts,
      SUM(success_count) as total_successes
    FROM fix_patterns
  `);
  
  const overall = overallStmt.get() as any;
  
  const totalPatterns = overall.total_patterns || 0;
  const totalAttempts = overall.total_attempts || 0;
  const totalSuccesses = overall.total_successes || 0;
  const overallSuccessRate = totalAttempts > 0 ? totalSuccesses / totalAttempts : 0;
  
  // Get statistics by failure type
  const byTypeStmt = db.prepare(`
    SELECT 
      SUBSTR(failure_pattern, 1, INSTR(failure_pattern, ':') - 1) as failure_type,
      COUNT(*) as pattern_count,
      SUM(success_count) as successes,
      SUM(failure_count) as failures
    FROM fix_patterns
    WHERE INSTR(failure_pattern, ':') > 0
    GROUP BY failure_type
  `);
  
  const byTypeRows = byTypeStmt.all() as any[];
  
  const patternsByType: Record<string, { count: number; successRate: number }> = {};
  
  for (const row of byTypeRows) {
    const total = row.successes + row.failures;
    patternsByType[row.failure_type] = {
      count: row.pattern_count,
      successRate: total > 0 ? row.successes / total : 0
    };
  }
  
  return {
    totalPatterns,
    totalAttempts,
    overallSuccessRate,
    patternsByType
  };
}
