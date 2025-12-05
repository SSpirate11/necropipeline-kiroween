import { getDatabase } from './database.js';
import type { GeneratedFix, FilePatch } from '../types/index.js';
import { randomUUID } from 'crypto';

/**
 * Save a generated fix to the database
 */
export function saveGeneratedFix(fix: Omit<GeneratedFix, 'id'>): GeneratedFix {
  const db = getDatabase();
  const id = randomUUID();
  
  // Insert generated fix
  const stmt = db.prepare(`
    INSERT INTO generated_fixes (id, failure_id, explanation, confidence_score, ai_prompt)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    fix.failureId,
    fix.explanation,
    fix.confidenceScore,
    fix.aiPrompt
  );
  
  // Insert file patches
  if (fix.patches.length > 0) {
    const patchStmt = db.prepare(`
      INSERT INTO file_patches (id, fix_id, file_path, old_content, new_content, diff_preview)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    for (const patch of fix.patches) {
      patchStmt.run(
        randomUUID(),
        id,
        patch.path,
        patch.oldContent,
        patch.newContent,
        patch.diffPreview
      );
    }
  }
  
  return {
    id,
    ...fix
  };
}

/**
 * Retrieve a generated fix by ID
 */
export function getGeneratedFix(id: string): GeneratedFix | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, failure_id, explanation, confidence_score, ai_prompt
    FROM generated_fixes
    WHERE id = ?
  `);
  
  const row = stmt.get(id) as any;
  
  if (!row) {
    return null;
  }
  
  // Get file patches
  const patchesStmt = db.prepare(`
    SELECT file_path, old_content, new_content, diff_preview
    FROM file_patches
    WHERE fix_id = ?
  `);
  
  const patchRows = patchesStmt.all(id) as any[];
  
  const patches: FilePatch[] = patchRows.map(patch => ({
    path: patch.file_path,
    oldContent: patch.old_content,
    newContent: patch.new_content,
    diffPreview: patch.diff_preview
  }));
  
  return {
    id: row.id,
    failureId: row.failure_id,
    explanation: row.explanation,
    confidenceScore: row.confidence_score,
    aiPrompt: row.ai_prompt,
    patches
  };
}

/**
 * Retrieve a generated fix by failure ID
 */
export function getGeneratedFixByFailureId(failureId: string): GeneratedFix | null {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, failure_id, explanation, confidence_score, ai_prompt
    FROM generated_fixes
    WHERE failure_id = ?
  `);
  
  const row = stmt.get(failureId) as any;
  
  if (!row) {
    return null;
  }
  
  // Get file patches
  const patchesStmt = db.prepare(`
    SELECT file_path, old_content, new_content, diff_preview
    FROM file_patches
    WHERE fix_id = ?
  `);
  
  const patchRows = patchesStmt.all(row.id) as any[];
  
  const patches: FilePatch[] = patchRows.map(patch => ({
    path: patch.file_path,
    oldContent: patch.old_content,
    newContent: patch.new_content,
    diffPreview: patch.diff_preview
  }));
  
  return {
    id: row.id,
    failureId: row.failure_id,
    explanation: row.explanation,
    confidenceScore: row.confidence_score,
    aiPrompt: row.ai_prompt,
    patches
  };
}

/**
 * Get all generated fixes
 */
export function getAllGeneratedFixes(): GeneratedFix[] {
  const db = getDatabase();
  
  const stmt = db.prepare(`
    SELECT id, failure_id, explanation, confidence_score, ai_prompt
    FROM generated_fixes
  `);
  
  const rows = stmt.all() as any[];
  
  return rows.map(row => {
    // Get file patches for each fix
    const patchesStmt = db.prepare(`
      SELECT file_path, old_content, new_content, diff_preview
      FROM file_patches
      WHERE fix_id = ?
    `);
    
    const patchRows = patchesStmt.all(row.id) as any[];
    
    const patches: FilePatch[] = patchRows.map(patch => ({
      path: patch.file_path,
      oldContent: patch.old_content,
      newContent: patch.new_content,
      diffPreview: patch.diff_preview
    }));
    
    return {
      id: row.id,
      failureId: row.failure_id,
      explanation: row.explanation,
      confidenceScore: row.confidence_score,
      aiPrompt: row.ai_prompt,
      patches
    };
  });
}

/**
 * Delete a generated fix by ID
 */
export function deleteGeneratedFix(id: string): void {
  const db = getDatabase();
  
  // Delete file patches first (foreign key constraint)
  const deletePatchesStmt = db.prepare(`
    DELETE FROM file_patches
    WHERE fix_id = ?
  `);
  deletePatchesStmt.run(id);
  
  // Delete generated fix
  const stmt = db.prepare(`
    DELETE FROM generated_fixes
    WHERE id = ?
  `);
  
  stmt.run(id);
}
