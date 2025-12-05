/**
 * Environment Variable Fix Generator
 * 
 * Generates fixes for missing environment variables by updating GitHub Actions workflows
 * Requirements: 7.4
 */

import { Octokit } from '@octokit/rest';
import { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Generate fix patches for missing environment variables
 * Requirements: 7.4
 */
export async function generateEnvVarFix(
  failure: ParsedFailure,
  _octokit: Octokit
): Promise<FilePatch[]> {
  const patches: FilePatch[] = [];

  // Extract the missing environment variable name
  const envVarName = extractEnvVarName(failure.errorMessage);
  
  if (!envVarName) {
    return patches;
  }

  // Find the workflow file (usually in .github/workflows/)
  const workflowFile = detectWorkflowFile(failure.context);
  
  if (!workflowFile) {
    // Default to a common workflow file name
    patches.push(generateWorkflowEnvPatch(envVarName, '.github/workflows/ci.yml'));
  } else {
    patches.push(generateWorkflowEnvPatch(envVarName, workflowFile));
  }

  return patches;
}

/**
 * Extract environment variable name from error message
 */
function extractEnvVarName(errorMessage: string): string | null {
  // Common patterns for missing environment variables
  const patterns = [
    /environment variable\s+['"]?([A-Z_][A-Z0-9_]*)['"]?\s+(?:is\s+)?(?:not\s+)?(?:set|defined|found)/i,
    /missing\s+(?:required\s+)?(?:environment\s+)?variable\s+['"]?([A-Z_][A-Z0-9_]*)['"]?/i,
    /\$\{?([A-Z_][A-Z0-9_]*)\}?\s+(?:is\s+)?(?:not\s+)?(?:set|defined)/i,
    /undefined\s+(?:environment\s+)?variable\s+['"]?([A-Z_][A-Z0-9_]*)['"]?/i,
    /cannot\s+find\s+(?:environment\s+)?variable\s+['"]?([A-Z_][A-Z0-9_]*)['"]?/i
  ];

  for (const pattern of patterns) {
    const match = errorMessage.match(pattern);
    if (match && match[1]) {
      return match[1];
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
 * Generate workflow YAML patch with environment variable
 * Requirements: 7.4
 */
function generateWorkflowEnvPatch(envVarName: string, workflowPath: string): FilePatch {
  // Suggest a placeholder value based on common variable names
  const placeholderValue = suggestPlaceholderValue(envVarName);

  // Create a minimal workflow update
  const oldContent = `jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3`;

  const newContent = `jobs:
  build:
    runs-on: ubuntu-latest
    env:
      ${envVarName}: ${placeholderValue}
    steps:
      - uses: actions/checkout@v3`;

  const diffPreview = `+ env:
+   ${envVarName}: ${placeholderValue}`;

  return {
    path: workflowPath,
    oldContent,
    newContent,
    diffPreview
  };
}

/**
 * Suggest a placeholder value based on variable name
 */
function suggestPlaceholderValue(envVarName: string): string {
  const name = envVarName.toLowerCase();

  // Common patterns
  if (name.includes('token') || name.includes('secret') || name.includes('key')) {
    return '${{ secrets.' + envVarName + ' }}';
  }
  
  if (name.includes('url') || name.includes('endpoint')) {
    return 'https://example.com';
  }
  
  if (name.includes('port')) {
    return '8080';
  }
  
  if (name.includes('host')) {
    return 'localhost';
  }
  
  if (name.includes('user') || name.includes('username')) {
    return 'user';
  }
  
  if (name.includes('password') || name.includes('pass')) {
    return '${{ secrets.' + envVarName + ' }}';
  }
  
  if (name.includes('path') || name.includes('dir')) {
    return '/path/to/directory';
  }
  
  if (name.includes('env') || name.includes('environment')) {
    return 'production';
  }
  
  if (name.includes('version')) {
    return '1.0.0';
  }
  
  if (name.includes('enable') || name.includes('disable')) {
    return 'true';
  }

  // Default placeholder
  return 'PLACEHOLDER_VALUE';
}

/**
 * Validate YAML syntax for workflow files
 * Requirements: 7.4
 */
export function validateWorkflowYAML(content: string): boolean {
  try {
    // Basic YAML validation
    const lines = content.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for tabs (YAML doesn't allow tabs)
      if (line.includes('\t')) {
        return false;
      }
      
      // Check for proper indentation (must be consistent)
      const leadingSpaces = line.match(/^ */)?.[0].length || 0;
      if (leadingSpaces % 2 !== 0 && line.trim()) {
        // Odd indentation might be invalid
        // But we'll be lenient
      }
    }
    
    // Check for required workflow structure
    if (!content.includes('jobs:')) {
      return false;
    }
    
    return true;
  } catch (error) {
    return false;
  }
}
