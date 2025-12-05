/**
 * Smart File Prioritization for AI Context
 * 
 * Scores files by relevance to the failure and returns the most important ones
 */

import path from 'path';
import type { ParsedFailure } from '../types/index.js';

export interface FileRelevance {
  path: string;
  score: number;
  reason: string[];
}

/**
 * Calculate relevance score for a file based on the failure
 */
export function calculateFileRelevance(
  filePath: string,
  failure: ParsedFailure
): number {
  let score = 0;
  const reasons: string[] = [];

  // Direct mention in error message (highest priority)
  if (failure.errorMessage.includes(filePath)) {
    score += 100;
    reasons.push('mentioned in error');
  }

  // Mentioned in stack trace
  if (failure.stackTrace?.includes(filePath)) {
    score += 80;
    reasons.push('in stack trace');
  }

  // Is an affected file
  const isAffectedFile = failure.affectedFiles.some(f => f.path === filePath);
  if (isAffectedFile) {
    score += 70;
    reasons.push('directly affected');
  }

  // Same directory as first affected file
  if (failure.affectedFiles.length > 0) {
    const affectedDir = path.dirname(failure.affectedFiles[0].path);
    const fileDir = path.dirname(filePath);
    
    if (fileDir === affectedDir) {
      score += 40;
      reasons.push('same directory');
    }
  }

  // Configuration files (very important for understanding build context)
  const configFiles = [
    'package.json',
    'tsconfig.json',
    'jest.config.js',
    'jest.config.ts',
    'vitest.config.ts',
    'vite.config.ts',
    '.eslintrc.js',
    '.eslintrc.json',
  ];
  
  const basename = path.basename(filePath);
  if (configFiles.includes(basename)) {
    score += 60;
    reasons.push('config file');
  }

  // Test files are important for test failures
  if (failure.failureType === 'test_failure') {
    if (filePath.includes('.test.') || filePath.includes('.spec.')) {
      score += 50;
      reasons.push('test file');
    }
  }

  // Implementation file for test
  if (failure.failureType === 'test_failure' && failure.affectedFiles.length > 0) {
    const testFile = failure.affectedFiles[0].path;
    const implFile = testFile
      .replace(/\.test\.(js|ts|jsx|tsx)$/, '.$1')
      .replace(/\.spec\.(js|ts|jsx|tsx)$/, '.$1');
    
    if (filePath === implFile) {
      score += 65;
      reasons.push('implementation for failing test');
    }
  }

  // Common utility directories
  if (filePath.includes('/utils/') || filePath.includes('/helpers/') || filePath.includes('/lib/')) {
    score += 25;
    reasons.push('utility/helper');
  }

  // Types/interfaces (helpful for understanding structure)
  if (filePath.includes('/types/') || filePath.includes('/interfaces/')) {
    score += 20;
    reasons.push('type definitions');
  }

  // README for project context
  if (basename === 'README.md') {
    score += 30;
    reasons.push('project documentation');
  }

  return score;
}

/**
 * Prioritize files by relevance to the failure
 */
export function prioritizeFiles(
  availableFiles: string[],
  failure: ParsedFailure,
  maxFiles: number = 10
): FileRelevance[] {
  const scoredFiles: FileRelevance[] = availableFiles.map(file => {
    const reasons: string[] = [];
    let score = 0;

    // Direct mention in error message
    if (failure.errorMessage.includes(file)) {
      score += 100;
      reasons.push('mentioned in error');
    }

    // Stack trace
    if (failure.stackTrace?.includes(file)) {
      score += 80;
      reasons.push('in stack trace');
    }

    // Affected file
    if (failure.affectedFiles.some(f => f.path === file)) {
      score += 70;
      reasons.push('directly affected');
    }

    // Same directory
    if (failure.affectedFiles.length > 0) {
      const affectedDir = path.dirname(failure.affectedFiles[0].path);
      if (path.dirname(file) === affectedDir) {
        score += 40;
        reasons.push('same directory');
      }
    }

    // Config files
    const configFiles = ['package.json', 'tsconfig.json', 'jest.config', 'vitest.config', 'vite.config'];
    if (configFiles.some(cf => file.includes(cf))) {
      score += 60;
      reasons.push('config file');
    }

    // Test files
    if ((file.includes('.test.') || file.includes('.spec.')) && failure.failureType === 'test_failure') {
      score += 50;
      reasons.push('test file');
    }

    // Implementation file
    if (failure.failureType === 'test_failure' && failure.affectedFiles.length > 0) {
      const testFile = failure.affectedFiles[0].path;
      const implFile = testFile
        .replace(/\.test\.(js|ts|jsx|tsx)$/, '.$1')
        .replace(/\.spec\.(js|ts|jsx|tsx)$/, '.$1');
      
      if (file === implFile) {
        score += 65;
        reasons.push('implementation');
      }
    }

    // Utilities
    if (file.includes('/utils/') || file.includes('/helpers/')) {
      score += 25;
      reasons.push('utility');
    }

    // Types
    if (file.includes('/types/') || file.includes('/interfaces/')) {
      score += 20;
      reasons.push('types');
    }

    // README
    if (file.endsWith('README.md')) {
      score += 30;
      reasons.push('docs');
    }

    return { path: file, score, reason: reasons };
  });

  // Sort by score descending and take top N
  return scoredFiles
    .sort((a, b) => b.score - a.score)
    .slice(0, maxFiles);
}

/**
 * Get essential configuration files
 */
export function getEssentialConfigFiles(): string[] {
  return [
    'package.json',
    'tsconfig.json',
    'jest.config.js',
    'jest.config.ts',
    'vitest.config.ts',
    'vite.config.ts',
    '.eslintrc.js',
    '.eslintrc.json',
    'webpack.config.js',
  ];
}
