/**
 * Timeout Fix Generator
 * 
 * Generates fixes for timeout issues by updating GitHub Actions workflows
 * Requirements: 7.5
 */

import { Octokit } from '@octokit/rest';
import { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Generate fix patches for timeout issues
 * Requirements: 7.5
 */
export async function generateTimeoutFix(
  failure: ParsedFailure,
  _octokit: Octokit
): Promise<FilePatch[]> {
  const patches: FilePatch[] = [];

  // Extract the current timeout value if available
  const currentTimeout = extractCurrentTimeout(failure.errorMessage, failure.context);
  
  // Calculate new timeout (2x original, or default to 30 minutes)
  const newTimeout = calculateNewTimeout(currentTimeout);

  // Find the workflow file
  const workflowFile = detectWorkflowFile(failure.context);
  
  if (!workflowFile) {
    // Default to a common workflow file name
    patches.push(generateTimeoutPatch(newTimeout, '.github/workflows/ci.yml', currentTimeout));
  } else {
    patches.push(generateTimeoutPatch(newTimeout, workflowFile, currentTimeout));
  }

  return patches;
}

/**
 * Extract current timeout value from error message or context
 */
function extractCurrentTimeout(errorMessage: string, context: string): number | null {
  const combined = errorMessage + ' ' + context;

  // Look for timeout values in minutes
  const patterns = [
    /timeout(?:-minutes)?:\s*(\d+)/i,
    /timed?\s+out\s+after\s+(\d+)\s*(?:minute|min)/i,
    /exceeded\s+(?:the\s+)?(?:time\s+)?limit\s+of\s+(\d+)\s*(?:minute|min)/i,
    /(\d+)\s*(?:minute|min)\s+timeout/i
  ];

  for (const pattern of patterns) {
    const match = combined.match(pattern);
    if (match && match[1]) {
      return parseInt(match[1], 10);
    }
  }

  return null;
}

/**
 * Detect workflow file from context
 */
function detectWorkflowFile(context: string): string | null {
  // Look for workflow file references in the context
  const workflowMatch = context.match(/\.github\/workflows\/([a-zA-Z0-9_-]+\.ya?ml)/);
  
  if (workflowMatch) {
    return `.github/workflows/${workflowMatch[1]}`;
  }

  return null;
}

/**
 * Calculate new timeout value (2x original or default)
 * Requirements: 7.5
 */
function calculateNewTimeout(currentTimeout: number | null): number {
  if (currentTimeout) {
    // Double the current timeout
    return currentTimeout * 2;
  }
  
  // Default GitHub Actions timeout is 360 minutes (6 hours)
  // If we don't know the current timeout, assume it was the default
  // and set to 30 minutes as a reasonable starting point
  return 30;
}

/**
 * Generate workflow YAML patch with increased timeout
 * Requirements: 7.5
 */
function generateTimeoutPatch(
  newTimeout: number,
  workflowPath: string,
  currentTimeout: number | null
): FilePatch {
  let oldContent: string;
  let newContent: string;
  let diffPreview: string;

  if (currentTimeout) {
    // Update existing timeout
    oldContent = `jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: ${currentTimeout}
    steps:
      - uses: actions/checkout@v3`;

    newContent = `jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: ${newTimeout}
    steps:
      - uses: actions/checkout@v3`;

    diffPreview = `- timeout-minutes: ${currentTimeout}
+ timeout-minutes: ${newTimeout}`;
  } else {
    // Add new timeout
    oldContent = `jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3`;

    newContent = `jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: ${newTimeout}
    steps:
      - uses: actions/checkout@v3`;

    diffPreview = `+ timeout-minutes: ${newTimeout}`;
  }

  return {
    path: workflowPath,
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Validate that new timeout is greater than original
 * Requirements: 7.5
 */
export function validateTimeoutIncrease(
  oldTimeout: number | null,
  newTimeout: number
): boolean {
  if (oldTimeout === null) {
    // If we don't know the old timeout, any positive value is valid
    return newTimeout > 0;
  }
  
  // New timeout must be greater than old timeout
  return newTimeout > oldTimeout;
}

/**
 * Validate workflow YAML with timeout configuration
 * Requirements: 7.5
 */
export function validateTimeoutYAML(content: string): boolean {
  try {
    // Check for valid YAML structure
    const lines = content.split('\n');
    
    for (const line of lines) {
      // Check for tabs (YAML doesn't allow tabs)
      if (line.includes('\t')) {
        return false;
      }
    }
    
    // Check for timeout-minutes field
    if (!content.includes('timeout-minutes:')) {
      return false;
    }
    
    // Extract timeout value and validate it's a positive number
    const timeoutMatch = content.match(/timeout-minutes:\s*(\d+)/);
    if (timeoutMatch) {
      const timeout = parseInt(timeoutMatch[1], 10);
      if (timeout <= 0) {
        return false;
      }
    }
    
    return true;
  } catch (error) {
    return false;
  }
}
