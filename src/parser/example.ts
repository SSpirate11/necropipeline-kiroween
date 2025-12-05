/**
 * Example usage of the Log Parser component
 * This file demonstrates how to use the parser in practice
 */

import { createLogParser } from './index.js';
import type { FailureEvent } from '../types/index.js';

// Example: Parse a test failure
async function exampleTestFailure() {
  const parser = createLogParser({
    githubToken: process.env.GITHUB_TOKEN || 'your-token-here',
  });

  const mockEvent: FailureEvent = {
    id: 'test-1',
    repository: 'owner/repo',
    workflowName: 'CI',
    runId: 12345,
    commitSha: 'abc123',
    failureTime: new Date(),
    status: 'pending',
  };

  // Note: In real usage, this would fetch logs from GitHub
  // For this example, we're showing the structure
  console.log('Parser created successfully:', parser);
  console.log('Ready to parse logs for event:', mockEvent.id);
}

// Example log patterns that the parser can handle
const exampleLogs = {
  testFailure: `
    FAIL src/app.test.js
    ● Test Suite › should calculate correctly
      expect(received).toBe(expected)
      Expected: 5
      Received: 3
      at Object.<anonymous> (src/app.test.js:10:5)
  `,

  dependencyError: `
    npm ERR! 404 Not Found - GET https://registry.npmjs.org/nonexistent-package
    npm ERR! 404 'nonexistent-package@^1.0.0' is not in the npm registry.
  `,

  syntaxError: `
    src/app.js:10:5: SyntaxError: Unexpected token '}'
    Expected ';' before '}'
  `,

  lintError: `
    /home/user/project/src/app.js
      10:5  error  'foo' is not defined  no-undef
    ✖ 1 problem (1 error, 0 warnings)
  `,

  timeout: `
    Error: Timeout of 5000ms exceeded
    The operation timed out after 5 seconds
  `,

  envVariable: `
    Error: Required environment variable API_KEY is not set
    Please configure the API_KEY environment variable
  `,
};

console.log('Example log patterns:', Object.keys(exampleLogs));

export { exampleTestFailure, exampleLogs };
