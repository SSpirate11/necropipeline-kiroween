/**
 * Test Failure Parser
 * Extracts test-specific information from logs
 * Requirements: 2.3
 */

import type { AffectedFile } from '../types/index.js';

/**
 * Parsed test failure information
 */
export interface TestFailureInfo {
  testName: string;
  assertionType?: string;
  expected?: string;
  actual?: string;
  testFile?: string;
  lineNumber?: number;
}

/**
 * Parse test failure information from logs
 * Supports: Jest, Pytest, JUnit, Mocha, and other common frameworks
 * Requirements: 2.3
 */
export function parseTestFailure(logs: string): TestFailureInfo | null {
  // Try different test framework parsers
  const parsers = [
    parseJestFailure,
    parsePytestFailure,
    parseMochaFailure,
    parseJUnitFailure,
    parseGenericTestFailure,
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
 * Parse Jest test failures
 * Pattern: FAIL path/to/test.test.js
 *   ● Test Suite › test name
 *     expect(received).toBe(expected)
 */
function parseJestFailure(logs: string): TestFailureInfo | null {
  // Jest test name pattern
  const testNamePattern = /●\s+(.+?)(?:\n|$)/;
  const testNameMatch = testNamePattern.exec(logs);

  if (!testNameMatch) {
    return null;
  }

  const testName = testNameMatch[1].trim();

  // Jest assertion patterns
  const assertionPatterns = [
    /expect\(.*?\)\.(toBe|toEqual|toMatch|toContain|toBeTruthy|toBeFalsy|toBeNull|toBeUndefined)\(/,
    /Expected:\s*(.+?)\s*Received:\s*(.+?)(?:\n|$)/s,
  ];

  let assertionType: string | undefined;
  let expected: string | undefined;
  let actual: string | undefined;

  for (const pattern of assertionPatterns) {
    const match = pattern.exec(logs);
    if (match) {
      if (match[1] && match[2]) {
        // Expected/Received pattern
        expected = match[1].trim();
        actual = match[2].trim();
        assertionType = 'equality';
      } else if (match[1]) {
        // Assertion method pattern
        assertionType = match[1];
      }
      break;
    }
  }

  // Extract test file and line number
  const filePattern = /FAIL\s+(.+?\.(?:test|spec)\.[jt]sx?):?(\d+)?/;
  const fileMatch = filePattern.exec(logs);

  return {
    testName,
    assertionType,
    expected,
    actual,
    testFile: fileMatch?.[1],
    lineNumber: fileMatch?.[2] ? parseInt(fileMatch[2], 10) : undefined,
  };
}

/**
 * Parse Pytest test failures
 * Pattern: FAILED tests/test_file.py::test_name - AssertionError
 *   assert actual == expected
 */
function parsePytestFailure(logs: string): TestFailureInfo | null {
  // Pytest failure pattern
  const failurePattern = /FAILED\s+(.+?\.py)::(\w+)/;
  const match = failurePattern.exec(logs);

  if (!match) {
    return null;
  }

  const testFile = match[1];
  const testName = match[2];

  // Extract assertion details
  const assertPattern = /assert\s+(.+?)\s*(==|!=|>|<|>=|<=|in|not in)\s+(.+?)(?:\n|$)/;
  const assertMatch = assertPattern.exec(logs);

  let assertionType: string | undefined;
  let expected: string | undefined;
  let actual: string | undefined;

  if (assertMatch) {
    actual = assertMatch[1].trim();
    assertionType = assertMatch[2].trim();
    expected = assertMatch[3].trim();
  }

  // Extract line number
  const linePattern = new RegExp(`${testFile}:(\\d+)`);
  const lineMatch = linePattern.exec(logs);

  return {
    testName,
    assertionType,
    expected,
    actual,
    testFile,
    lineNumber: lineMatch?.[1] ? parseInt(lineMatch[1], 10) : undefined,
  };
}

/**
 * Parse Mocha test failures
 * Pattern: 1) Test Suite "test name":
 *   AssertionError: expected 'actual' to equal 'expected'
 */
function parseMochaFailure(logs: string): TestFailureInfo | null {
  // Mocha test name pattern
  const testNamePattern = /\d+\)\s+(.+?)["'](.+?)["']/;
  const match = testNamePattern.exec(logs);

  if (!match) {
    return null;
  }

  const testName = `${match[1].trim()} "${match[2].trim()}"`;

  // Mocha assertion pattern
  const assertPattern = /expected\s+['"]?(.+?)['"]?\s+to\s+(equal|be|match|contain)\s+['"]?(.+?)['"]?(?:\n|$)/;
  const assertMatch = assertPattern.exec(logs);

  let assertionType: string | undefined;
  let expected: string | undefined;
  let actual: string | undefined;

  if (assertMatch) {
    actual = assertMatch[1].trim();
    assertionType = assertMatch[2].trim();
    expected = assertMatch[3].trim();
  }

  // Extract file location
  const filePattern = /at\s+.*?\((.+?\.(?:test|spec)\.[jt]sx?):(\d+):\d+\)/;
  const fileMatch = filePattern.exec(logs);

  return {
    testName,
    assertionType,
    expected,
    actual,
    testFile: fileMatch?.[1],
    lineNumber: fileMatch?.[2] ? parseInt(fileMatch[2], 10) : undefined,
  };
}

/**
 * Parse JUnit test failures
 * Pattern: testName(ClassName) Time elapsed: X s <<< FAILURE!
 *   Expected: <expected>
 *   Actual: <actual>
 */
function parseJUnitFailure(logs: string): TestFailureInfo | null {
  // JUnit test pattern
  const testPattern = /(\w+)\((.+?)\).*?<<<\s*FAILURE!/;
  const match = testPattern.exec(logs);

  if (!match) {
    return null;
  }

  const testName = `${match[2]}.${match[1]}`;

  // Extract expected/actual
  const expectedPattern = /Expected:\s*<?(.+?)>?(?:\n|$)/;
  const actualPattern = /Actual:\s*<?(.+?)>?(?:\n|$)/;

  const expectedMatch = expectedPattern.exec(logs);
  const actualMatch = actualPattern.exec(logs);

  return {
    testName,
    assertionType: 'equality',
    expected: expectedMatch?.[1].trim(),
    actual: actualMatch?.[1].trim(),
  };
}

/**
 * Parse generic test failures
 * Fallback parser for unknown test frameworks
 */
function parseGenericTestFailure(logs: string): TestFailureInfo | null {
  // Look for common test failure indicators
  const patterns = [
    /Test\s+['"]?(.+?)['"]?\s+failed/i,
    /Failure:\s+(.+?)(?:\n|$)/i,
    /AssertionError:\s+(.+?)(?:\n|$)/i,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(logs);
    if (match) {
      return {
        testName: match[1].trim(),
      };
    }
  }

  return null;
}

/**
 * Extract test file and line number from stack trace
 * Requirements: 2.3
 */
export function extractTestLocation(stackTrace: string): AffectedFile | null {
  // Look for test file patterns in stack trace
  const patterns = [
    /at\s+.*?\((.+?\.(?:test|spec)\.[jt]sx?):(\d+):\d+\)/,
    /File\s+"(.+?\.py)",\s+line\s+(\d+)/,
    /(.+?\.(?:test|spec)\.[jt]sx?):(\d+):\d+/,
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(stackTrace);
    if (match) {
      return {
        path: match[1],
        lineNumber: parseInt(match[2], 10),
      };
    }
  }

  return null;
}
