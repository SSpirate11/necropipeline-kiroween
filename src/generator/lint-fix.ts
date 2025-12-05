/**
 * Linting Fix Generator
 * 
 * Generates fixes for linting errors by correcting code style issues
 * Requirements: 7.3
 */

import { Octokit } from '@octokit/rest';
import { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Generate fix patches for linting errors
 * Requirements: 7.3
 */
export async function generateLintFix(
  failure: ParsedFailure,
  octokit: Octokit
): Promise<FilePatch[]> {
  const patches: FilePatch[] = [];

  // Get the affected file
  if (failure.affectedFiles.length === 0) {
    console.log('⚠️  No affected files found for lint fix');
    return patches;
  }

  const affectedFile = failure.affectedFiles[0];
  
  // Fetch the FULL file content from GitHub
  if (!failure.repository) {
    console.log('⚠️  No repository information available');
    return patches;
  }

  const [owner, repo] = failure.repository.split('/');
  
  try {
    console.log(`📥 Fetching full file content for ${affectedFile.path}...`);
    
    const { data: fileData } = await octokit.repos.getContent({
      owner,
      repo,
      path: affectedFile.path,
      ref: 'HEAD' // Get from main/master branch
    });

    if (!('content' in fileData) || !fileData.content) {
      console.log('⚠️  File content not found');
      return patches;
    }

    const fullFileContent = Buffer.from(fileData.content, 'base64').toString('utf-8');
    console.log(`✓ Fetched ${fullFileContent.split('\n').length} lines from ${affectedFile.path}`);
    
    // Apply the lint fix to the FULL file
    const fixedContent = applyLintFix(
      fullFileContent,
      failure.errorMessage,
      affectedFile.path
    );

    if (fixedContent && fixedContent !== fullFileContent) {
      console.log(`✓ Generated lint fix for ${affectedFile.path}`);
      patches.push({
        path: affectedFile.path,
        oldContent: fullFileContent,
        newContent: fixedContent,
        diffPreview: `Fixed linting errors`
      });
    } else {
      console.log(`⚠️  No changes needed for ${affectedFile.path}`);
    }
    
  } catch (error) {
    console.error(`❌ Failed to fetch file ${affectedFile.path}:`, error);
  }

  return patches;
}

/**
 * Apply linting fixes to the full file content
 */
function applyLintFix(
  fileContent: string,
  errorMessage: string,
  _filePath: string // Prefixed with underscore to indicate intentionally unused
): string | null {
  let fixedContent = fileContent;
  const rule = extractLintRule(errorMessage);

  console.log(`🔧 Applying lint fix for rule: ${rule}`);

  // Apply fixes based on common linting rules
  if (rule.includes('no-unused-vars') || rule.includes('unused-variable')) {
    fixedContent = removeUnusedVariable(fixedContent, errorMessage);
  }
  else if (rule.includes('no-console')) {
    fixedContent = removeConsoleStatement(fixedContent);
  }
  else if (rule.includes('quotes') || rule.includes('quote-style')) {
    fixedContent = fixQuoteStyle(fixedContent, errorMessage);
  }
  else if (rule.includes('semi') || rule.includes('semicolon')) {
    fixedContent = fixSemicolons(fixedContent, errorMessage);
  }
  else if (rule.includes('indent') || rule.includes('indentation')) {
    fixedContent = fixIndentation(fixedContent, errorMessage);
  }
  else if (rule.includes('trailing-space') || rule.includes('no-trailing-spaces')) {
    fixedContent = removeTrailingSpaces(fixedContent);
  }
  else if (rule.includes('eol-last') || rule.includes('final-newline')) {
    fixedContent = addFinalNewline(fixedContent);
  }
  else if (rule.includes('no-multiple-empty-lines')) {
    fixedContent = removeMultipleEmptyLines(fixedContent);
  }
  else if (rule.includes('comma-dangle') || rule.includes('trailing-comma')) {
    fixedContent = fixTrailingCommas(fixedContent, errorMessage);
  }
  else if (rule.includes('space-before-function-paren')) {
    fixedContent = fixFunctionParenSpacing(fixedContent, errorMessage);
  }
  else {
    console.log(`⚠️  Unknown lint rule: ${rule}`);
    return null;
  }

  return fixedContent !== fileContent ? fixedContent : null;
}

/**
 * Extract linting rule name from error message
 */
function extractLintRule(errorMessage: string): string {
  // Common patterns for linting rules
  const patterns = [
    /\[([a-z-]+)\]/i,  // [rule-name]
    /\(([a-z-]+)\)/i,  // (rule-name)
    /rule:\s*([a-z-]+)/i,  // rule: rule-name
    /([a-z-]+):/i  // rule-name:
  ];

  for (const pattern of patterns) {
    const match = errorMessage.match(pattern);
    if (match && match[1]) {
      return match[1].toLowerCase();
    }
  }

  return errorMessage.toLowerCase();
}

/**
 * Remove unused variable
 */
function removeUnusedVariable(code: string, errorMessage: string): string {
  // Extract variable name from error message
  const varMatch = errorMessage.match(/['"]([^'"]+)['"]\s+is\s+(?:defined|declared)\s+but\s+never\s+used/i);
  
  if (varMatch) {
    const varName = varMatch[1];
    // Remove the variable declaration line
    const lines = code.split('\n');
    const filtered = lines.filter(line => !line.includes(`${varName}`));
    return filtered.join('\n');
  }

  return code;
}

/**
 * Remove console statement
 */
function removeConsoleStatement(code: string): string {
  const lines = code.split('\n');
  const filtered = lines.filter(line => !line.trim().startsWith('console.'));
  return filtered.join('\n');
}

/**
 * Fix quote style (single vs double quotes)
 */
function fixQuoteStyle(code: string, errorMessage: string): string {
  if (errorMessage.includes('single')) {
    // Convert to single quotes
    return code.replace(/"([^"]*)"/g, "'$1'");
  } else if (errorMessage.includes('double')) {
    // Convert to double quotes
    return code.replace(/'([^']*)'/g, '"$1"');
  }
  return code;
}

/**
 * Fix semicolons (add or remove)
 */
function fixSemicolons(code: string, errorMessage: string): string {
  const lines = code.split('\n');
  
  if (errorMessage.includes('missing') || errorMessage.includes('expected')) {
    // Add semicolons
    return lines.map(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.endsWith(';') && !trimmed.endsWith('{') && !trimmed.endsWith('}')) {
        return line.trimEnd() + ';';
      }
      return line;
    }).join('\n');
  } else if (errorMessage.includes('unnecessary') || errorMessage.includes('extra')) {
    // Remove semicolons
    return lines.map(line => line.replace(/;+$/, '')).join('\n');
  }
  
  return code;
}

/**
 * Fix indentation
 */
function fixIndentation(code: string, errorMessage: string): string {
  // Detect desired indent size from error message
  let indentSize = 2;
  const sizeMatch = errorMessage.match(/(\d+)\s+space/i);
  if (sizeMatch) {
    indentSize = parseInt(sizeMatch[1], 10);
  }

  const lines = code.split('\n');
  let indentLevel = 0;
  
  return lines.map(line => {
    const trimmed = line.trim();
    
    if (!trimmed) return '';
    
    // Decrease indent for closing braces
    if (trimmed.startsWith('}') || trimmed.startsWith(']') || trimmed.startsWith(')')) {
      indentLevel = Math.max(0, indentLevel - 1);
    }
    
    const indented = ' '.repeat(indentLevel * indentSize) + trimmed;
    
    // Increase indent after opening braces
    if (trimmed.endsWith('{') || trimmed.endsWith('[') || trimmed.endsWith('(')) {
      indentLevel++;
    }
    
    return indented;
  }).join('\n');
}

/**
 * Remove trailing spaces
 */
function removeTrailingSpaces(code: string): string {
  return code.split('\n').map(line => line.trimEnd()).join('\n');
}

/**
 * Add final newline
 */
function addFinalNewline(code: string): string {
  if (!code.endsWith('\n')) {
    return code + '\n';
  }
  return code;
}

/**
 * Remove multiple consecutive empty lines
 */
function removeMultipleEmptyLines(code: string): string {
  return code.replace(/\n\n\n+/g, '\n\n');
}

/**
 * Fix trailing commas
 */
function fixTrailingCommas(code: string, errorMessage: string): string {
  if (errorMessage.includes('missing') || errorMessage.includes('expected')) {
    // Add trailing commas
    return code.replace(/([^,\s])\s*\n\s*([}\]])/g, '$1,\n$2');
  } else if (errorMessage.includes('unexpected') || errorMessage.includes('forbidden')) {
    // Remove trailing commas
    return code.replace(/,(\s*[}\]])/g, '$1');
  }
  return code;
}

/**
 * Fix spacing before function parentheses
 */
function fixFunctionParenSpacing(code: string, errorMessage: string): string {
  if (errorMessage.includes('missing') || errorMessage.includes('expected')) {
    // Add space before function paren
    return code.replace(/function(\w+)\(/g, 'function $1 (');
  } else if (errorMessage.includes('unexpected')) {
    // Remove space before function paren
    return code.replace(/function\s+(\w+)\s+\(/g, 'function $1(');
  }
  return code;
}

/**
 * Validate that linting fix would pass linting rules
 * Requirements: 7.3
 */
export function validateLintFix(content: string, _filePath: string): boolean {
  // Basic validation - check that the code is syntactically valid
  try {
    // Check for balanced brackets
    const openBrackets = (content.match(/[{[(]/g) || []).length;
    const closeBrackets = (content.match(/[}\])]/g) || []).length;
    
    if (openBrackets !== closeBrackets) {
      return false;
    }
    
    // Check for unterminated strings
    const quotes = (content.match(/["'`]/g) || []).length;
    if (quotes % 2 !== 0) {
      return false;
    }
    
    return true;
  } catch (error) {
    return false;
  }
}
