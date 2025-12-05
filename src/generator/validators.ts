/**
 * Fix Patch Validators
 * 
 * Validates generated fix patches for syntax correctness
 * Requirements: 3.5
 */

import { FilePatch } from '../types/index.js';

/**
 * Validate a fix patch before applying it
 * Requirements: 3.5
 */
export async function validatePatch(patch: FilePatch): Promise<void> {
  // Normalize the file path - strip GitHub Actions runner paths
  patch.path = normalizePatchPath(patch.path);
  
  const language = detectLanguageFromPath(patch.path);
  
  // Validate based on file type
  switch (language) {
    case 'javascript':
    case 'typescript':
      validateJavaScript(patch.newContent);
      break;
    
    case 'python':
      validatePython(patch.newContent);
      break;
    
    case 'java':
      validateJava(patch.newContent);
      break;
    
    case 'json':
      validateJSON(patch.newContent);
      break;
    
    case 'yaml':
      validateYAML(patch.newContent);
      break;
    
    case 'xml':
      validateXML(patch.newContent);
      break;
    
    case 'toml':
      validateTOML(patch.newContent);
      break;
    
    case 'dependency':
      validateDependencyFile(patch);
      break;
  }
}

/**
 * Normalize patch file path - strip GitHub Actions runner paths
 */
function normalizePatchPath(path: string): string {
  // Strip GitHub Actions runner paths
  // Pattern: /home/runner/work/repo-name/repo-name/path/to/file.js -> path/to/file.js
  const runnerPathMatch = path.match(/\/home\/runner\/work\/[^/]+\/[^/]+\/(.+)/);
  if (runnerPathMatch) {
    console.log(`🔧 Normalized path: ${path} → ${runnerPathMatch[1]}`);
    return runnerPathMatch[1];
  }

  // Strip other common CI absolute paths
  if (path.startsWith('/github/workspace/')) {
    return path.replace('/github/workspace/', '');
  }
  if (path.startsWith('/workspace/')) {
    return path.replace('/workspace/', '');
  }
  
  // Remove leading slash if present
  if (path.startsWith('/')) {
    console.log(`⚠️  Removing leading slash from path: ${path}`);
    return path.substring(1);
  }
  
  return path;
}

/**
 * Detect language from file path
 */
function detectLanguageFromPath(path: string): string {
  const fileName = path.split('/').pop()?.toLowerCase() || '';
  
  // Check for specific files first
  if (fileName === 'package.json') return 'json';
  if (fileName === 'requirements.txt') return 'dependency';
  if (fileName === 'pom.xml') return 'xml';
  if (fileName === 'cargo.toml') return 'toml';
  if (fileName.endsWith('.yml') || fileName.endsWith('.yaml')) return 'yaml';
  
  // Check extensions
  const ext = fileName.split('.').pop();
  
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
    
    case 'json':
      return 'json';
    
    case 'xml':
      return 'xml';
    
    case 'toml':
      return 'toml';
    
    default:
      return 'unknown';
  }
}

/**
 * Validate JavaScript/TypeScript syntax
 * Requirements: 3.5
 */
function validateJavaScript(content: string): void {
  // Basic syntax validation
  
  // Check for balanced brackets
  const brackets = { '{': '}', '[': ']', '(': ')' };
  const stack: string[] = [];
  
  for (const char of content) {
    if (char in brackets) {
      stack.push(char);
    } else if (Object.values(brackets).includes(char)) {
      const last = stack.pop();
      if (!last || brackets[last as keyof typeof brackets] !== char) {
        throw new Error('Unbalanced brackets in JavaScript code');
      }
    }
  }
  
  if (stack.length > 0) {
    throw new Error('Unclosed brackets in JavaScript code');
  }
  
  // Check for unterminated strings (basic check)
  const singleQuotes = (content.match(/(?<!\\)'/g) || []).length;
  const doubleQuotes = (content.match(/(?<!\\)"/g) || []).length;
  const backticks = (content.match(/(?<!\\)`/g) || []).length;
  
  if (singleQuotes % 2 !== 0 || doubleQuotes % 2 !== 0 || backticks % 2 !== 0) {
    throw new Error('Unterminated string in JavaScript code');
  }
}

/**
 * Validate Python syntax
 * Requirements: 3.5
 */
function validatePython(content: string): void {
  const lines = content.split('\n');
  
  // Check for basic Python syntax rules
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    if (!trimmed || trimmed.startsWith('#')) continue;
    
    // Check for colon after control structures
    if (/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(trimmed)) {
      if (!trimmed.endsWith(':')) {
        throw new Error(`Missing colon at line ${i + 1}: ${trimmed}`);
      }
    }
    
    // Check for proper indentation (must be spaces, not tabs mixed with spaces)
    const leadingWhitespace = line.match(/^[\s]*/)?.[0] || '';
    if (leadingWhitespace.includes('\t') && leadingWhitespace.includes(' ')) {
      throw new Error(`Mixed tabs and spaces at line ${i + 1}`);
    }
  }
  
  // Check for balanced brackets
  const openBrackets = (content.match(/[\[({]/g) || []).length;
  const closeBrackets = (content.match(/[\])}]/g) || []).length;
  
  if (openBrackets !== closeBrackets) {
    throw new Error('Unbalanced brackets in Python code');
  }
}

/**
 * Validate Java syntax
 * Requirements: 3.5
 */
function validateJava(content: string): void {
  // Check for balanced brackets
  const brackets = { '{': '}', '[': ']', '(': ')' };
  const stack: string[] = [];
  
  for (const char of content) {
    if (char in brackets) {
      stack.push(char);
    } else if (Object.values(brackets).includes(char)) {
      const last = stack.pop();
      if (!last || brackets[last as keyof typeof brackets] !== char) {
        throw new Error('Unbalanced brackets in Java code');
      }
    }
  }
  
  if (stack.length > 0) {
    throw new Error('Unclosed brackets in Java code');
  }
  
  // Check for semicolons at statement ends (basic check)
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    // Statements that should end with semicolon
    if (trimmed && 
        !trimmed.startsWith('//') && 
        !trimmed.startsWith('/*') &&
        !trimmed.endsWith('{') &&
        !trimmed.endsWith('}') &&
        !trimmed.endsWith(';') &&
        !/^(public|private|protected|class|interface|enum|@)/.test(trimmed)) {
      // This might be a statement missing semicolon
      // But we'll be lenient for now
    }
  }
}

/**
 * Validate JSON syntax
 * Requirements: 3.5
 */
function validateJSON(content: string): void {
  try {
    JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON: ${error}`);
  }
}

/**
 * Validate YAML syntax (basic)
 * Requirements: 3.5
 */
function validateYAML(content: string): void {
  // Basic YAML validation
  const lines = content.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for tabs (YAML doesn't allow tabs for indentation)
    if (line.includes('\t')) {
      throw new Error(`YAML does not allow tabs for indentation at line ${i + 1}`);
    }
    
    // Check for proper key-value format
    if (line.trim() && !line.trim().startsWith('#') && !line.trim().startsWith('-')) {
      if (line.includes(':')) {
        const parts = line.split(':');
        if (parts.length < 2) {
          throw new Error(`Invalid YAML key-value format at line ${i + 1}`);
        }
      }
    }
  }
}

/**
 * Validate XML syntax (basic)
 * Requirements: 3.5
 */
function validateXML(content: string): void {
  // Check for balanced tags
  const openTags = content.match(/<([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g) || [];
  const closeTags = content.match(/<\/([a-zA-Z][a-zA-Z0-9]*)>/g) || [];
  const selfClosing = content.match(/<[^>]*\/>/g) || [];
  
  // Extract tag names
  const openTagNames = openTags.map(tag => tag.match(/<([a-zA-Z][a-zA-Z0-9]*)/)?.[1]).filter(Boolean);
  const closeTagNames = closeTags.map(tag => tag.match(/<\/([a-zA-Z][a-zA-Z0-9]*)>/)?.[1]).filter(Boolean);
  
  // Account for self-closing tags
  const expectedCloses = openTagNames.length - selfClosing.length;
  
  if (closeTagNames.length !== expectedCloses) {
    throw new Error('Unbalanced XML tags');
  }
}

/**
 * Validate TOML syntax (basic)
 * Requirements: 3.5
 */
function validateTOML(content: string): void {
  const lines = content.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (!line || line.startsWith('#')) continue;
    
    // Check for section headers
    if (line.startsWith('[')) {
      if (!line.endsWith(']')) {
        throw new Error(`Invalid TOML section header at line ${i + 1}`);
      }
      continue;
    }
    
    // Check for key-value pairs
    if (line.includes('=')) {
      const parts = line.split('=');
      if (parts.length < 2) {
        throw new Error(`Invalid TOML key-value format at line ${i + 1}`);
      }
    }
  }
}

/**
 * Validate dependency configuration files
 * Requirements: 3.5
 */
function validateDependencyFile(patch: FilePatch): void {
  const fileName = patch.path.split('/').pop()?.toLowerCase() || '';
  
  if (fileName === 'package.json') {
    validateJSON(patch.newContent);
  } else if (fileName === 'requirements.txt') {
    // Basic requirements.txt validation
    const lines = patch.newContent.split('\n').filter(l => l.trim() && !l.startsWith('#'));
    for (const line of lines) {
      if (!/^[a-zA-Z0-9_-]+/.test(line)) {
        throw new Error(`Invalid requirement format: ${line}`);
      }
    }
  } else if (fileName === 'pom.xml') {
    validateXML(patch.newContent);
  } else if (fileName === 'cargo.toml') {
    validateTOML(patch.newContent);
  }
}
