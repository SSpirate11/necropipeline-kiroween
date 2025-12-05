/**
 * Example usage of AI explanation generation
 * 
 * This file demonstrates how the explanation generation works
 * with different failure types.
 */

import {
  generateExplanation,
  generateFallbackSuggestions,
  detectRepeatedPattern,
  generatePreventiveMeasures
} from './explanation.js';
import type { ParsedFailure } from '../types/index.js';

// Example 1: Test failure with spooky explanation
const testFailure: ParsedFailure = {
  eventId: 'evt-001',
  failureType: 'test_failure',
  errorMessage: 'Expected "Hello World" to equal "Hello Universe"',
  affectedFiles: [
    {
      path: 'src/greeting.test.ts',
      lineNumber: 42,
      snippet: 'expect(greeting).toBe("Hello Universe")'
    }
  ],
  context: 'Test suite: Greeting tests\nTest: should return correct greeting'
};

console.log('=== Test Failure Explanation ===');
console.log(generateExplanation(testFailure));
console.log('\n');

// Example 2: Dependency error with fallback suggestions
const dependencyFailure: ParsedFailure = {
  eventId: 'evt-002',
  failureType: 'dependency_error',
  errorMessage: 'Cannot find module "express"',
  affectedFiles: [],
  context: 'npm ERR! code MODULE_NOT_FOUND'
};

console.log('=== Dependency Error Explanation ===');
console.log(generateExplanation(dependencyFailure));
console.log('\n');

console.log('=== Fallback Suggestions (when fix fails) ===');
console.log(generateFallbackSuggestions(dependencyFailure));
console.log('\n');

// Example 3: Repeated pattern detection
const repeatedFailure: ParsedFailure = {
  eventId: 'evt-003',
  failureType: 'timeout',
  errorMessage: 'Job exceeded maximum execution time of 60 minutes',
  affectedFiles: [],
  context: 'Workflow: CI/CD Pipeline'
};

const historicalFailures: ParsedFailure[] = [
  {
    eventId: 'evt-hist-1',
    failureType: 'timeout',
    errorMessage: 'Job exceeded maximum execution time of 60 minutes',
    affectedFiles: [],
    context: 'Previous run'
  },
  {
    eventId: 'evt-hist-2',
    failureType: 'timeout',
    errorMessage: 'Job exceeded maximum execution time of 60 minutes',
    affectedFiles: [],
    context: 'Previous run'
  }
];

console.log('=== Repeated Pattern Detection ===');
const isRepeated = detectRepeatedPattern(repeatedFailure, historicalFailures);
console.log(`Pattern detected: ${isRepeated}`);

if (isRepeated) {
  console.log('\n=== Preventive Measures ===');
  console.log(generatePreventiveMeasures(repeatedFailure));
}
console.log('\n');

// Example 4: Syntax error with detailed location
const syntaxFailure: ParsedFailure = {
  eventId: 'evt-004',
  failureType: 'syntax_error',
  errorMessage: 'Unexpected token }',
  affectedFiles: [
    {
      path: 'src/utils/parser.ts',
      lineNumber: 127,
      snippet: 'function parse() { return data; }}'
    }
  ],
  context: 'TypeScript compilation failed',
  stackTrace: 'SyntaxError: Unexpected token }\n    at parse (src/utils/parser.ts:127:45)'
};

console.log('=== Syntax Error Explanation ===');
console.log(generateExplanation(syntaxFailure));
console.log('\n');

// Example 5: Environment variable missing
const envFailure: ParsedFailure = {
  eventId: 'evt-005',
  failureType: 'env_variable_missing',
  errorMessage: 'Environment variable DATABASE_URL is not defined',
  affectedFiles: [],
  context: 'Application startup failed'
};

console.log('=== Environment Variable Error Explanation ===');
console.log(generateExplanation(envFailure));
console.log('\n');

console.log('=== Fallback Suggestions for Env Error ===');
console.log(generateFallbackSuggestions(envFailure));
