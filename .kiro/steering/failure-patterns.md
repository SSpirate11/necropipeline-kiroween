# Failure Patterns and Log Parsing

This steering document defines common CI/CD failure patterns, regex patterns for log parsing, and categorization rules for the NecroPipeline system.

## Overview

The Log Parser component uses pattern matching to extract error information from CI/CD logs and categorize failures. This document provides the patterns and rules used for accurate failure detection and classification.

---

## Failure Type Categories

### 1. Test Failure
Tests that fail due to assertion mismatches, unexpected exceptions, or test timeouts.

**Indicators:**
- Test framework output (Jest, Pytest, JUnit, Mocha, etc.)
- Assertion failures
- Test count summaries showing failures

### 2. Dependency Error
Missing packages, version conflicts, or installation failures.

**Indicators:**
- Package manager errors (npm, pip, maven, cargo, etc.)
- "Module not found" or "Cannot find package"
- Version conflict messages

### 3. Syntax Error
Code that fails to parse or compile due to syntax violations.

**Indicators:**
- Compiler/interpreter errors
- "SyntaxError", "ParseError"
- Line and column numbers in error messages

### 4. Lint Error
Code style or quality violations detected by linters.

**Indicators:**
- Linter tool output (ESLint, Pylint, RuboCop, etc.)
- Style rule violations
- Code quality warnings elevated to errors

### 5. Timeout
Jobs or steps that exceed time limits.

**Indicators:**
- "timeout", "timed out", "exceeded time limit"
- GitHub Actions timeout messages
- Process killed due to time constraints

### 6. Environment Variable Missing
Required environment variables that are not set.

**Indicators:**
- "environment variable not set"
- "undefined variable"
- Configuration errors related to missing env vars

### 7. Unknown
Errors that don't match known patterns.

**Indicators:**
- Generic error messages
- Infrastructure failures
- Unrecognized error formats

---

## Regex Patterns for Log Parsing

### General Error Markers

```typescript
// High-level error indicators
const ERROR_MARKERS = [
  /\bERROR\b/i,
  /\bFAIL(ED)?\b/i,
  /\bException\b/,
  /\bError:/,
  /\bFatal\b/i,
  /\b✗\b/,
  /\b❌\b/,
  /\bCRITICAL\b/i,
];

// Extract error lines
const ERROR_LINE_PATTERN = /^.*?(ERROR|FAIL|Exception|Fatal).*$/gim;
```

### Test Framework Patterns

#### Jest (JavaScript/TypeScript)
```typescript
const JEST_PATTERNS = {
  // Test failure summary
  summary: /Tests:\s+(\d+)\s+failed.*?(\d+)\s+passed/i,
  
  // Individual test failure
  testFailure: /●\s+(.+?)\n\n\s+expect\((.+?)\)\.(.+?)\n/s,
  
  // Assertion details
  assertion: /Expected:\s+(.+?)\n\s+Received:\s+(.+?)$/m,
  
  // File and line
  location: /at\s+(?:Object\.|)(.+?)\s+\((.+?):(\d+):(\d+)\)/,
};

// Example log:
// ● calculateTotal › should sum array values
//
//   expect(received).toBe(expected)
//
//   Expected: 60
//   Received: 50
//
//   at Object.<anonymous> (src/utils.test.ts:10:25)
```

#### Pytest (Python)
```typescript
const PYTEST_PATTERNS = {
  // Test failure header
  testFailure: /_{10,}\s+(.+?)\s+_{10,}/,
  
  // Assertion error
  assertion: /AssertionError:\s+assert\s+(.+?)$/m,
  
  // Expected vs actual
  comparison: /E\s+assert\s+(.+?)\s+==\s+(.+?)$/m,
  
  // File and line
  location: /(.+?\.py):(\d+):\s+in\s+(.+?)$/m,
  
  // Summary
  summary: /=+\s+(\d+)\s+failed.*?(\d+)\s+passed/i,
};

// Example log:
// ____________ test_calculate_total ____________
//
// def test_calculate_total():
// >   assert calculate_total([10, 20]) == 30
// E   assert 40 == 30
//
// tests/test_utils.py:15: AssertionError
```

#### JUnit (Java)
```typescript
const JUNIT_PATTERNS = {
  // Test failure
  testFailure: /Tests run:\s+(\d+),\s+Failures:\s+(\d+)/i,
  
  // Assertion error
  assertion: /org\.junit\..*?AssertionError:\s+(.+?)$/m,
  
  // Expected vs actual
  comparison: /expected:<(.+?)>\s+but was:<(.+?)>/i,
  
  // Location
  location: /at\s+(.+?)\((.+?\.java):(\d+)\)/,
};
```

#### Mocha (JavaScript)
```typescript
const MOCHA_PATTERNS = {
  // Test failure count
  summary: /(\d+)\s+failing/i,
  
  // Individual failure
  testFailure: /\d+\)\s+(.+?):/,
  
  // Assertion
  assertion: /AssertionError:\s+(.+?)$/m,
  
  // Expected vs actual
  comparison: /expected\s+(.+?)\s+to\s+(?:equal|be)\s+(.+?)$/i,
};
```

### Dependency Error Patterns

#### npm (Node.js)
```typescript
const NPM_PATTERNS = {
  // Missing package
  missingPackage: /npm ERR!.*?Cannot find module ['"](.+?)['"]/i,
  
  // Version conflict
  versionConflict: /npm ERR!.*?ERESOLVE.*?could not resolve/i,
  
  // Package name from error
  packageName: /npm ERR!.*?['"](.+?)@(.+?)['"]/,
  
  // Peer dependency
  peerDependency: /npm ERR!.*?peer\s+(.+?)@(.+?)\s+from/i,
};

// Example log:
// npm ERR! code MODULE_NOT_FOUND
// npm ERR! Cannot find module 'lodash'
```

#### pip (Python)
```typescript
const PIP_PATTERNS = {
  // Missing package
  missingPackage: /ModuleNotFoundError:\s+No module named ['"](.+?)['"]/,
  
  // Installation error
  installError: /ERROR:\s+Could not find a version that satisfies.*?(.+?)\s+\(/i,
  
  // Package name
  packageName: /pip install\s+(.+?)(?:\s|$)/,
  
  // Version requirement
  versionSpec: /(.+?)==(.+?)$/,
};

// Example log:
// ModuleNotFoundError: No module named 'requests'
// ERROR: Could not find a version that satisfies the requirement pandas>=1.0.0
```

#### Maven (Java)
```typescript
const MAVEN_PATTERNS = {
  // Missing dependency
  missingDependency: /Could not resolve dependencies.*?(.+?):(.+?):(.+?)/s,
  
  // Artifact not found
  artifactNotFound: /Could not find artifact\s+(.+?):(.+?):jar:(.+?)/,
  
  // Group, artifact, version
  coordinates: /(.+?):(.+?):(.+?)$/,
};
```

#### Cargo (Rust)
```typescript
const CARGO_PATTERNS = {
  // Missing crate
  missingCrate: /error:\s+no matching package named `(.+?)`/i,
  
  // Version conflict
  versionConflict: /error:\s+failed to select a version for `(.+?)`/i,
  
  // Crate name and version
  crateSpec: /(.+?)\s+=\s+['"](.+?)['"]/,
};
```

### Syntax Error Patterns

#### JavaScript/TypeScript
```typescript
const JS_SYNTAX_PATTERNS = {
  // Syntax error
  syntaxError: /SyntaxError:\s+(.+?)$/m,
  
  // Unexpected token
  unexpectedToken: /Unexpected token\s+(.+?)$/i,
  
  // File and line
  location: /at\s+(.+?):(\d+):(\d+)/,
  
  // Missing bracket/paren
  missingBracket: /Unexpected end of (?:input|file)/i,
};

// Example log:
// SyntaxError: Unexpected token '}'
// at Module._compile (internal/modules/cjs/loader.js:723:23)
// at Object.Module._extensions..js (internal/modules/cjs/loader.js:789:10)
```

#### Python
```typescript
const PYTHON_SYNTAX_PATTERNS = {
  // Syntax error
  syntaxError: /SyntaxError:\s+(.+?)$/m,
  
  // Invalid syntax
  invalidSyntax: /File "(.+?)", line (\d+).*?SyntaxError:\s+(.+?)$/s,
  
  // Indentation error
  indentationError: /IndentationError:\s+(.+?)$/m,
  
  // File and line
  location: /File "(.+?)", line (\d+)/,
};

// Example log:
// File "src/utils.py", line 15
//   def calculate_total(items)
//                            ^
// SyntaxError: invalid syntax
```

#### Java
```typescript
const JAVA_SYNTAX_PATTERNS = {
  // Compilation error
  compileError: /(.+?\.java):(\d+):\s+error:\s+(.+?)$/m,
  
  // Symbol not found
  symbolNotFound: /error:\s+cannot find symbol.*?symbol:\s+(.+?)$/ms,
  
  // Missing semicolon
  missingSemicolon: /error:\s+';' expected/i,
};
```

### Linting Error Patterns

#### ESLint (JavaScript/TypeScript)
```typescript
const ESLINT_PATTERNS = {
  // Error line
  error: /(.+?):(\d+):(\d+):\s+error\s+(.+?)\s+(.+?)$/,
  
  // Warning line
  warning: /(.+?):(\d+):(\d+):\s+warning\s+(.+?)\s+(.+?)$/,
  
  // Summary
  summary: /(\d+)\s+errors?.*?(\d+)\s+warnings?/i,
  
  // Rule name
  ruleName: /\((.+?)\)$/,
};

// Example log:
// src/utils.ts:10:5: error 'unused' is assigned a value but never used (no-unused-vars)
```

#### Pylint (Python)
```typescript
const PYLINT_PATTERNS = {
  // Error line
  error: /(.+?):(\d+):(\d+):\s+([A-Z]\d+):\s+(.+?)\s+\((.+?)\)/,
  
  // Rating
  rating: /Your code has been rated at ([\d.]+)\/10/,
};

// Example log:
// src/utils.py:15:0: C0103: Variable name "X" doesn't conform to snake_case naming style (invalid-name)
```

#### RuboCop (Ruby)
```typescript
const RUBOCOP_PATTERNS = {
  // Offense
  offense: /(.+?):(\d+):(\d+):\s+([A-Z]):\s+(.+?)$/,
  
  // Summary
  summary: /(\d+)\s+offenses?\s+detected/i,
};
```

### Timeout Patterns

```typescript
const TIMEOUT_PATTERNS = {
  // Generic timeout
  timeout: /timeout|timed out|exceeded.*?time.*?limit/i,
  
  // GitHub Actions timeout
  githubTimeout: /The job running on runner.*?has exceeded the maximum execution time/i,
  
  // Process killed
  processKilled: /Process.*?killed.*?timeout/i,
  
  // Duration exceeded
  durationExceeded: /exceeded.*?(\d+)\s+(?:minute|second|hour)/i,
};

// Example log:
// Error: The job running on runner GitHub Actions 2 has exceeded the maximum execution time of 360 minutes.
```

### Environment Variable Patterns

```typescript
const ENV_VAR_PATTERNS = {
  // Variable not set
  notSet: /(?:environment variable|env var).*?['"](.+?)['"].*?(?:not set|undefined|missing)/i,
  
  // Undefined variable
  undefined: /(.+?)\s+is not defined/i,
  
  // Required variable
  required: /(?:required|missing).*?(?:environment variable|env var).*?['"](.+?)['"]/i,
  
  // Variable name extraction
  varName: /\$\{?([A-Z_][A-Z0-9_]*)\}?/,
};

// Example log:
// Error: Environment variable 'DATABASE_URL' is not set
// Error: Required environment variable DATABASE_URL is missing
```

---

## Categorization Rules

### Decision Tree

```typescript
function categorizeFailure(log: string): FailureType {
  // 1. Check for test failures (highest priority)
  if (matchesAny(log, TEST_FRAMEWORK_PATTERNS)) {
    return 'test_failure';
  }
  
  // 2. Check for dependency errors
  if (matchesAny(log, DEPENDENCY_PATTERNS)) {
    return 'dependency_error';
  }
  
  // 3. Check for syntax errors
  if (matchesAny(log, SYNTAX_ERROR_PATTERNS)) {
    return 'syntax_error';
  }
  
  // 4. Check for linting errors
  if (matchesAny(log, LINTING_PATTERNS)) {
    return 'lint_error';
  }
  
  // 5. Check for timeouts
  if (matchesAny(log, TIMEOUT_PATTERNS)) {
    return 'timeout';
  }
  
  // 6. Check for environment variable issues
  if (matchesAny(log, ENV_VAR_PATTERNS)) {
    return 'env_variable_missing';
  }
  
  // 7. Default to unknown
  return 'unknown';
}
```

### Priority Order

When multiple patterns match, use this priority:

1. **Test Failure** - Most common and specific
2. **Dependency Error** - Clear package manager output
3. **Syntax Error** - Compiler/interpreter errors
4. **Lint Error** - Code quality issues
5. **Timeout** - Time-based failures
6. **Environment Variable** - Configuration issues
7. **Unknown** - Fallback category

### Confidence Scoring

```typescript
interface PatternMatch {
  type: FailureType;
  confidence: number; // 0-1
  matches: RegExpMatchArray[];
}

function scoreMatch(log: string, patterns: RegExp[]): number {
  const matchCount = patterns.filter(p => p.test(log)).length;
  const totalPatterns = patterns.length;
  
  // Confidence based on pattern match ratio
  return matchCount / totalPatterns;
}
```

---

## Extraction Strategies

### Error Message Extraction

```typescript
function extractErrorMessage(log: string): string {
  // 1. Find lines with error markers
  const errorLines = log.split('\n').filter(line =>
    ERROR_MARKERS.some(marker => marker.test(line))
  );
  
  // 2. Get first substantial error line
  const mainError = errorLines.find(line => line.length > 20);
  
  // 3. Clean up formatting
  return mainError?.trim() || 'Unknown error';
}
```

### Stack Trace Extraction

```typescript
function extractStackTrace(log: string, errorLine: number): string {
  const lines = log.split('\n');
  const stackLines: string[] = [];
  
  // Start from error line and collect stack frames
  for (let i = errorLine + 1; i < lines.length; i++) {
    const line = lines[i];
    
    // Stop at empty line or next error
    if (!line.trim() || ERROR_MARKERS.some(m => m.test(line))) {
      break;
    }
    
    // Collect lines that look like stack frames
    if (/^\s+at\s+/.test(line) || /^\s+File\s+"/.test(line)) {
      stackLines.push(line.trim());
    }
  }
  
  return stackLines.join('\n');
}
```

### Context Extraction

```typescript
function extractContext(log: string, errorLine: number, contextLines: number = 5): string {
  const lines = log.split('\n');
  const start = Math.max(0, errorLine - contextLines);
  const end = Math.min(lines.length, errorLine + contextLines + 1);
  
  return lines.slice(start, end).join('\n');
}
```

### File and Line Number Extraction

```typescript
function extractLocation(log: string): AffectedFile[] {
  const locations: AffectedFile[] = [];
  
  // Try different location patterns
  const patterns = [
    /at\s+(?:Object\.|)(.+?)\s+\((.+?):(\d+):(\d+)\)/, // JavaScript
    /File "(.+?)", line (\d+)/, // Python
    /(.+?\.java):(\d+):\s+error:/, // Java
    /(.+?):(\d+):(\d+):\s+error/, // Generic
  ];
  
  for (const pattern of patterns) {
    const matches = log.matchAll(new RegExp(pattern, 'g'));
    for (const match of matches) {
      locations.push({
        path: match[2] || match[1],
        lineNumber: parseInt(match[3] || match[2], 10),
      });
    }
  }
  
  return locations;
}
```

---

## Common Failure Patterns and Solutions

### Pattern 1: Test Assertion Mismatch

**Pattern:**
```
Expected: 50
Received: 60
```

**Common Causes:**
- Logic error in implementation
- Incorrect test expectation
- Missing test setup/teardown

**Solution Approach:**
- Analyze the difference between expected and actual
- Check if implementation changed without updating tests
- Verify test data and setup

### Pattern 2: Missing Dependency

**Pattern:**
```
Cannot find module 'lodash'
```

**Common Causes:**
- Dependency not listed in package.json
- Dependency not installed in CI environment
- Wrong package name

**Solution Approach:**
- Add dependency to configuration file
- Verify package name spelling
- Check if it should be a dev dependency

### Pattern 3: Syntax Error - Missing Bracket

**Pattern:**
```
SyntaxError: Unexpected end of input
```

**Common Causes:**
- Missing closing brace, bracket, or parenthesis
- Incomplete function or class definition

**Solution Approach:**
- Count opening and closing brackets
- Check for incomplete code blocks
- Verify function/class structure

### Pattern 4: Linting - Unused Variable

**Pattern:**
```
'variable' is assigned a value but never used
```

**Common Causes:**
- Leftover from refactoring
- Debugging code not removed
- Variable intended for future use

**Solution Approach:**
- Remove unused variable
- Use variable if it was intended
- Prefix with underscore if intentionally unused

### Pattern 5: Timeout in CI

**Pattern:**
```
The job has exceeded the maximum execution time of 60 minutes
```

**Common Causes:**
- Tests running too slowly
- Infinite loop or hang
- Resource constraints

**Solution Approach:**
- Increase timeout limit
- Optimize slow tests
- Check for hanging processes

### Pattern 6: Missing Environment Variable

**Pattern:**
```
Environment variable 'API_KEY' is not set
```

**Common Causes:**
- Variable not configured in CI
- Typo in variable name
- Variable not passed to job

**Solution Approach:**
- Add variable to workflow configuration
- Use GitHub secrets for sensitive values
- Verify variable name matches code

---

## Multi-Line Error Handling

### Handling Multi-Line Stack Traces

```typescript
function parseMultiLineError(log: string): ParsedFailure {
  const lines = log.split('\n');
  let errorMessage = '';
  let stackTrace = '';
  let inStackTrace = false;
  
  for (const line of lines) {
    if (ERROR_MARKERS.some(m => m.test(line))) {
      errorMessage = line.trim();
      inStackTrace = true;
    } else if (inStackTrace) {
      if (/^\s+at\s+/.test(line) || /^\s+File\s+"/.test(line)) {
        stackTrace += line + '\n';
      } else if (line.trim() === '') {
        break; // End of stack trace
      }
    }
  }
  
  return { errorMessage, stackTrace: stackTrace.trim() };
}
```

### Handling Multi-Line Test Output

```typescript
function parseTestFailure(log: string): TestFailureDetails {
  const lines = log.split('\n');
  let testName = '';
  let expected = '';
  let received = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Test name (Jest format)
    if (/●\s+/.test(line)) {
      testName = line.replace(/●\s+/, '').trim();
    }
    
    // Expected value
    if (/Expected:/.test(line)) {
      expected = line.replace(/Expected:/, '').trim();
    }
    
    // Received value
    if (/Received:/.test(line)) {
      received = line.replace(/Received:/, '').trim();
    }
  }
  
  return { testName, expected, received };
}
```

---

## Testing Patterns

### Property-Based Tests for Pattern Matching

```typescript
// Property 4: Log error extraction completeness
// For any log containing error markers, extraction should find at least one error
test('error extraction finds errors in logs', () => {
  fc.assert(fc.property(
    logWithErrorArbitrary(),
    (log) => {
      const errors = extractErrorMessage(log);
      expect(errors.length).toBeGreaterThan(0);
    }
  ), { numRuns: 100 });
});

// Property 8: Failure type categorization completeness
// For any log, categorization returns exactly one valid FailureType
test('categorization returns valid failure type', () => {
  fc.assert(fc.property(
    fc.string(),
    (log) => {
      const type = categorizeFailure(log);
      expect(VALID_FAILURE_TYPES).toContain(type);
    }
  ), { numRuns: 100 });
});
```

---

## Maintenance and Updates

### Adding New Patterns

When adding new failure patterns:

1. **Document the pattern** with examples
2. **Add regex patterns** to appropriate category
3. **Update categorization rules** if needed
4. **Add test cases** for the new pattern
5. **Update this document** with the new pattern

### Pattern Performance

Monitor pattern matching performance:
- Track regex execution time
- Optimize slow patterns
- Use anchors (^, $) when possible
- Avoid excessive backtracking

### Pattern Accuracy

Track pattern accuracy metrics:
- True positives: Correctly identified failures
- False positives: Incorrectly categorized failures
- False negatives: Missed failures
- Adjust patterns based on accuracy data

---

## Integration with Fix Generator

### Passing Parsed Data to Fix Generator

```typescript
const parsedFailure: ParsedFailure = {
  eventId: event.id,
  failureType: categorizeFailure(log),
  errorMessage: extractErrorMessage(log),
  stackTrace: extractStackTrace(log),
  affectedFiles: extractLocation(log),
  context: extractContext(log),
};

// Use parsed data in fix generation prompt
const fix = await generateFix(parsedFailure);
```

### Validating Fixes Against Patterns

```typescript
// Ensure fix addresses the specific failure type
function validateFix(fix: GeneratedFix, failure: ParsedFailure): boolean {
  switch (failure.failureType) {
    case 'dependency_error':
      return validateDependencyFix(fix);
    case 'syntax_error':
      return validateSyntaxFix(fix);
    // ... other types
  }
}
```

---

## References

- **Requirements**: 1.1, 1.5, 2.2, 2.3, 2.4, 2.5, 2.6
- **Design Properties**: 4, 5, 6, 7, 8
- **Related Components**: Log Parser, Fix Generator

This document should be updated as new failure patterns are discovered and new CI/CD platforms are supported.
