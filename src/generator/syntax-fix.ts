/**
 * Syntax Fix Generator
 * 
 * Generates fixes for syntax errors in code
 * Requirements: 3.4
 */

import { Octokit } from '@octokit/rest';
import { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Generate fix patches for syntax errors
 * Requirements: 3.4
 */
export async function generateSyntaxFix(
  failure: ParsedFailure,
  _octokit: Octokit
): Promise<FilePatch[]> {
  const patches: FilePatch[] = [];

  // Get the affected file
  if (failure.affectedFiles.length === 0) {
    return patches;
  }

  const affectedFile = failure.affectedFiles[0];
  
  // Analyze the syntax error and generate a fix
  const fix = generateSyntaxCorrection(
    failure.errorMessage,
    affectedFile.snippet || '',
    affectedFile.path
  );

  if (fix) {
    patches.push(fix);
  }

  return patches;
}

/**
 * Generate syntax correction based on error type
 */
function generateSyntaxCorrection(
  errorMessage: string,
  snippet: string,
  filePath: string
): FilePatch | null {
  // Detect language from file extension
  const language = detectLanguage(filePath);

  // Try to fix common syntax errors
  let fixedContent = snippet;
  let diffPreview = '';

  // Missing semicolon (JavaScript/TypeScript/Java/C++)
  if (/missing semicolon|expected ';'/i.test(errorMessage)) {
    fixedContent = addMissingSemicolon(snippet);
    diffPreview = 'Added missing semicolon';
  }
  
  // Missing closing bracket/brace/parenthesis
  else if (/unexpected end of file|expected '\}'/i.test(errorMessage)) {
    fixedContent = addClosingBracket(snippet, errorMessage);
    diffPreview = 'Added missing closing bracket';
  }
  
  // Missing colon (Python)
  else if (/expected ':'/i.test(errorMessage) && language === 'python') {
    fixedContent = addMissingColon(snippet);
    diffPreview = 'Added missing colon';
  }
  
  // Indentation error (Python)
  else if (/indentation|unexpected indent/i.test(errorMessage) && language === 'python') {
    fixedContent = fixIndentation(snippet);
    diffPreview = 'Fixed indentation';
  }
  
  // Missing comma
  else if (/expected ','/i.test(errorMessage)) {
    fixedContent = addMissingComma(snippet);
    diffPreview = 'Added missing comma';
  }
  
  // Unclosed string
  else if (/unterminated string|unclosed string/i.test(errorMessage)) {
    fixedContent = closeString(snippet);
    diffPreview = 'Closed unterminated string';
  }

  // If we made a fix, return the patch
  if (fixedContent !== snippet) {
    return {
      path: filePath,
      oldContent: snippet,
      newContent: fixedContent,
      diffPreview
    };
  }

  return null;
}

/**
 * Detect programming language from file path
 */
function detectLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase();
  
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'mjs':
      return 'javascript';
    
    case 'ts':
    case 'tsx':
      return 'typescript';
    
    case 'py':
      return 'python';
    
    case 'java':
      return 'java';
    
    case 'cpp':
    case 'cc':
    case 'cxx':
      return 'cpp';
    
    case 'c':
      return 'c';
    
    case 'rs':
      return 'rust';
    
    case 'go':
      return 'go';
    
    case 'rb':
      return 'ruby';
    
    default:
      return 'unknown';
  }
}

/**
 * Add missing semicolon to the end of a line
 */
function addMissingSemicolon(code: string): string {
  const lines = code.split('\n');
  
  // Find the last non-empty line
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (line && !line.endsWith(';') && !line.endsWith('{') && !line.endsWith('}')) {
      lines[i] = lines[i].trimEnd() + ';';
      break;
    }
  }
  
  return lines.join('\n');
}

/**
 * Add missing closing bracket/brace/parenthesis
 */
function addClosingBracket(code: string, errorMessage: string): string {
  // Determine which bracket is missing
  let closingChar = '}';
  
  if (/expected '\)'/i.test(errorMessage)) {
    closingChar = ')';
  } else if (/expected '\]'/i.test(errorMessage)) {
    closingChar = ']';
  }

  // Count opening and closing brackets
  const opening = closingChar === '}' ? '{' : closingChar === ')' ? '(' : '[';
  const openCount = (code.match(new RegExp(`\\${opening}`, 'g')) || []).length;
  const closeCount = (code.match(new RegExp(`\\${closingChar}`, 'g')) || []).length;

  // Add missing closing brackets
  const missing = openCount - closeCount;
  if (missing > 0) {
    return code + closingChar.repeat(missing);
  }

  return code;
}

/**
 * Add missing colon (Python)
 */
function addMissingColon(code: string): string {
  const lines = code.split('\n');
  
  // Find lines that should end with colon (if, for, while, def, class, etc.)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(line)) {
      if (!line.endsWith(':')) {
        lines[i] = lines[i].trimEnd() + ':';
      }
    }
  }
  
  return lines.join('\n');
}

/**
 * Fix indentation (Python)
 */
function fixIndentation(code: string): string {
  const lines = code.split('\n');
  let indentLevel = 0;
  const indentSize = 4; // Standard Python indentation
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (!line) continue;
    
    // Decrease indent for closing keywords
    if (/^(return|break|continue|pass)/.test(line)) {
      lines[i] = ' '.repeat(indentLevel * indentSize) + line;
      continue;
    }
    
    // Apply current indent level
    lines[i] = ' '.repeat(indentLevel * indentSize) + line;
    
    // Increase indent after colon
    if (line.endsWith(':')) {
      indentLevel++;
    }
  }
  
  return lines.join('\n');
}

/**
 * Add missing comma
 */
function addMissingComma(code: string): string {
  const lines = code.split('\n');
  
  // Find the line that needs a comma
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i].trim();
    const nextLine = lines[i + 1].trim();
    
    // If current line doesn't end with comma and next line exists
    if (line && nextLine && !line.endsWith(',') && !line.endsWith('{') && !line.endsWith('[')) {
      lines[i] = lines[i].trimEnd() + ',';
      break;
    }
  }
  
  return lines.join('\n');
}

/**
 * Close unterminated string
 */
function closeString(code: string): string {
  // Count quotes
  const singleQuotes = (code.match(/'/g) || []).length;
  const doubleQuotes = (code.match(/"/g) || []).length;
  const backticks = (code.match(/`/g) || []).length;

  // Add missing quote
  if (singleQuotes % 2 !== 0) {
    return code + "'";
  } else if (doubleQuotes % 2 !== 0) {
    return code + '"';
  } else if (backticks % 2 !== 0) {
    return code + '`';
  }

  return code;
}
