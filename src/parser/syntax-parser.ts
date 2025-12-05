/**
 * Syntax Error Parser
 * Extracts syntax error information from logs
 * Requirements: 2.5
 */

import type { AffectedFile } from '../types/index.js';

/**
 * Parsed syntax error information
 */
export interface SyntaxErrorInfo {
  filePath: string;
  lineNumber?: number;
  columnNumber?: number;
  errorDescription: string;
  language?: 'javascript' | 'typescript' | 'python' | 'java' | 'unknown';
}

/**
 * Parse syntax error information from logs
 * Supports: JavaScript, TypeScript, Python, Java, and other common languages
 * Requirements: 2.5
 */
export function parseSyntaxError(logs: string): SyntaxErrorInfo | null {
  // Try different language-specific parsers
  const parsers = [
    parseJavaScriptSyntaxError,
    parseTypeScriptSyntaxError,
    parsePythonSyntaxError,
    parseJavaSyntaxError,
    parseGenericSyntaxError,
  ];

  for (const parser of parsers) {
    const result = parser(logs);
    if (result) {
      return result;
    }
  }

  return null;
}

/**
 * Parse JavaScript syntax errors
 * Pattern: SyntaxError: Unexpected token '}' at file.js:10:5
 */
function parseJavaScriptSyntaxError(logs: string): SyntaxErrorInfo | null {
  // JavaScript SyntaxError pattern
  const patterns = [
    // SyntaxError: message at file.js:10:5
    /SyntaxError:\s*(.+?)\s+at\s+(.+?):(\d+):(\d+)/,
    // file.js:10:5: SyntaxError: message
    /(.+?):(\d+):(\d+):\s*SyntaxError:\s*(.+?)(?:\n|$)/,
    // SyntaxError: message in file.js (line 10)
    /SyntaxError:\s*(.+?)\s+in\s+(.+?)\s+\(line\s+(\d+)\)/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      // Different patterns have different capture group orders
      if (pattern === patterns[0]) {
        return {
          filePath: normalizeFilePath(match[2]),
          lineNumber: parseInt(match[3], 10),
          columnNumber: parseInt(match[4], 10),
          errorDescription: match[1].trim(),
          language: 'javascript',
        };
      } else if (pattern === patterns[1]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          columnNumber: parseInt(match[3], 10),
          errorDescription: match[4].trim(),
          language: 'javascript',
        };
      } else if (pattern === patterns[2]) {
        return {
          filePath: normalizeFilePath(match[2]),
          lineNumber: parseInt(match[3], 10),
          errorDescription: match[1].trim(),
          language: 'javascript',
        };
      }
    }
  }

  return null;
}

/**
 * Parse TypeScript syntax errors
 * Pattern: error TS2304: Cannot find name 'foo' at file.ts(10,5)
 */
function parseTypeScriptSyntaxError(logs: string): SyntaxErrorInfo | null {
  // TypeScript error pattern
  const patterns = [
    // file.ts(10,5): error TS2304: message
    /(.+?)\((\d+),(\d+)\):\s*error\s+TS\d+:\s*(.+?)(?:\n|$)/,
    // error TS2304: message at file.ts:10:5
    /error\s+TS\d+:\s*(.+?)\s+at\s+(.+?):(\d+):(\d+)/,
    // file.ts:10:5 - error TS2304: message
    /(.+?):(\d+):(\d+)\s*-\s*error\s+TS\d+:\s*(.+?)(?:\n|$)/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      if (pattern === patterns[0]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          columnNumber: parseInt(match[3], 10),
          errorDescription: match[4].trim(),
          language: 'typescript',
        };
      } else if (pattern === patterns[1]) {
        return {
          filePath: normalizeFilePath(match[2]),
          lineNumber: parseInt(match[3], 10),
          columnNumber: parseInt(match[4], 10),
          errorDescription: match[1].trim(),
          language: 'typescript',
        };
      } else if (pattern === patterns[2]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          columnNumber: parseInt(match[3], 10),
          errorDescription: match[4].trim(),
          language: 'typescript',
        };
      }
    }
  }

  return null;
}

/**
 * Parse Python syntax errors
 * Pattern: File "file.py", line 10
 *            SyntaxError: invalid syntax
 */
function parsePythonSyntaxError(logs: string): SyntaxErrorInfo | null {
  // Python SyntaxError pattern
  const patterns = [
    // File "file.py", line 10 ... SyntaxError: message
    /File\s+"(.+?)",\s+line\s+(\d+)[\s\S]*?SyntaxError:\s*(.+?)(?:\n|$)/,
    // file.py:10: SyntaxError: message
    /(.+?\.py):(\d+):\s*SyntaxError:\s*(.+?)(?:\n|$)/,
    // SyntaxError: message (file.py, line 10)
    /SyntaxError:\s*(.+?)\s+\((.+?\.py),\s+line\s+(\d+)\)/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      if (pattern === patterns[0]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'python',
        };
      } else if (pattern === patterns[1]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'python',
        };
      } else if (pattern === patterns[2]) {
        return {
          filePath: normalizeFilePath(match[2]),
          lineNumber: parseInt(match[3], 10),
          errorDescription: match[1].trim(),
          language: 'python',
        };
      }
    }
  }

  return null;
}

/**
 * Parse Java syntax errors
 * Pattern: file.java:10: error: ';' expected
 */
function parseJavaSyntaxError(logs: string): SyntaxErrorInfo | null {
  // Java compilation error pattern
  const patterns = [
    // file.java:10: error: message
    /(.+?\.java):(\d+):\s*error:\s*(.+?)(?:\n|$)/,
    // file.java:10:5: error: message
    /(.+?\.java):(\d+):(\d+):\s*error:\s*(.+?)(?:\n|$)/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      if (pattern === patterns[0]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'java',
        };
      } else if (pattern === patterns[1]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          columnNumber: parseInt(match[3], 10),
          errorDescription: match[4].trim(),
          language: 'java',
        };
      }
    }
  }

  return null;
}

/**
 * Parse generic syntax errors
 * Fallback parser for unknown languages
 */
function parseGenericSyntaxError(logs: string): SyntaxErrorInfo | null {
  // Generic syntax error patterns
  const patterns = [
    // file.ext:10: Parse error: message
    /(.+?\.\w+):(\d+):\s*(?:Parse error|Syntax error):\s*(.+?)(?:\n|$)/i,
    // Parse error in file.ext at line 10: message
    /(?:Parse error|Syntax error)\s+in\s+(.+?\.\w+)\s+at\s+line\s+(\d+):\s*(.+?)(?:\n|$)/i,
    // file.ext(10): error: message
    /(.+?\.\w+)\((\d+)\):\s*error:\s*(.+?)(?:\n|$)/i,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      if (pattern === patterns[0]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'unknown',
        };
      } else if (pattern === patterns[1]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'unknown',
        };
      } else if (pattern === patterns[2]) {
        return {
          filePath: normalizeFilePath(match[1]),
          lineNumber: parseInt(match[2], 10),
          errorDescription: match[3].trim(),
          language: 'unknown',
        };
      }
    }
  }

  return null;
}

/**
 * Normalize file path (handle both relative and absolute paths)
 * Requirements: 2.5
 */
function normalizeFilePath(path: string): string {
  // Remove leading/trailing whitespace
  path = path.trim();

  // Handle Windows paths (convert backslashes to forward slashes)
  path = path.replace(/\\/g, '/');

  // Remove quotes if present
  path = path.replace(/^["']|["']$/g, '');

  // Strip GitHub Actions runner paths
  // Pattern: /home/runner/work/repo-name/repo-name/path/to/file.js -> path/to/file.js
  const runnerPathMatch = path.match(/\/home\/runner\/work\/[^/]+\/[^/]+\/(.+)/);
  if (runnerPathMatch) {
    path = runnerPathMatch[1];
  }

  // Strip other common CI absolute paths
  path = path.replace(/^\/github\/workspace\//, '');
  path = path.replace(/^\/workspace\//, '');

  return path;
}

/**
 * Convert SyntaxErrorInfo to AffectedFile
 */
export function syntaxErrorToAffectedFile(
  error: SyntaxErrorInfo
): AffectedFile {
  return {
    path: error.filePath,
    lineNumber: error.lineNumber,
    snippet: error.errorDescription,
  };
}

/**
 * Extract all syntax errors from logs (may have multiple)
 * Requirements: 2.5
 */
export function extractAllSyntaxErrors(logs: string): SyntaxErrorInfo[] {
  const errors: SyntaxErrorInfo[] = [];
  const lines = logs.split('\n');

  for (let i = 0; i < lines.length; i++) {
    // Try to parse each line as a potential syntax error
    const lineContext = lines.slice(i, Math.min(i + 5, lines.length)).join('\n');
    const error = parseSyntaxError(lineContext);
    
    if (error) {
      // Avoid duplicates
      const isDuplicate = errors.some(
        (e) =>
          e.filePath === error.filePath &&
          e.lineNumber === error.lineNumber &&
          e.errorDescription === error.errorDescription
      );
      
      if (!isDuplicate) {
        errors.push(error);
      }
    }
  }

  return errors;
}
