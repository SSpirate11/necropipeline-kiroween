/**
 * AI Prompt Templates for Fix Generation
 * 
 * Requirements: 3.1
 */

import { ParsedFailure, HistoricalFix, FailureType } from '../types/index.js';

/**
 * Build an AI prompt for fix generation
 * Requirements: 3.1
 */
export function buildPrompt(
  failure: ParsedFailure,
  similarFixes: HistoricalFix[]
): string {
  const template = getPromptTemplate(failure.failureType);
  
  let prompt = template
    .replace('{ERROR_MESSAGE}', failure.errorMessage)
    .replace('{CONTEXT}', failure.context)
    .replace('{STACK_TRACE}', failure.stackTrace || 'No stack trace available');

  // Add affected files information
  if (failure.affectedFiles.length > 0) {
    const filesInfo = failure.affectedFiles
      .map(f => {
        let info = `- ${f.path}`;
        if (f.lineNumber) info += ` (line ${f.lineNumber})`;
        if (f.snippet) info += `\n  Code: ${f.snippet}`;
        return info;
      })
      .join('\n');
    
    prompt = prompt.replace('{AFFECTED_FILES}', filesInfo);
  } else {
    prompt = prompt.replace('{AFFECTED_FILES}', 'No specific files identified');
  }

  // Add historical context if available
  if (similarFixes.length > 0) {
    const historyInfo = similarFixes
      .slice(0, 3) // Top 3 similar fixes
      .map((fix, idx) => 
        `${idx + 1}. Pattern: ${fix.failurePattern}\n   Fix: ${fix.fixPattern}\n   Success Rate: ${(fix.successRate * 100).toFixed(1)}%`
      )
      .join('\n\n');
    
    prompt += `\n\nSimilar fixes from history:\n${historyInfo}`;
  }

  return prompt;
}

/**
 * Get prompt template for a specific failure type
 */
function getPromptTemplate(failureType: FailureType): string {
  switch (failureType) {
    case 'test_failure':
      return TEST_FAILURE_TEMPLATE;
    
    case 'dependency_error':
      return DEPENDENCY_ERROR_TEMPLATE;
    
    case 'syntax_error':
      return SYNTAX_ERROR_TEMPLATE;
    
    case 'lint_error':
      return LINT_ERROR_TEMPLATE;
    
    case 'timeout':
      return TIMEOUT_TEMPLATE;
    
    case 'env_variable_missing':
      return ENV_VARIABLE_TEMPLATE;
    
    default:
      return UNKNOWN_ERROR_TEMPLATE;
  }
}

// ============================================================================
// Prompt Templates
// ============================================================================

const TEST_FAILURE_TEMPLATE = `
You are a debugging expert helping to fix a failed test in a CI/CD pipeline.

**Failure Type:** Test Failure

**Error Message:**
{ERROR_MESSAGE}

**Stack Trace:**
{STACK_TRACE}

**Affected Files:**
{AFFECTED_FILES}

**Context:**
{CONTEXT}

Please analyze this test failure and generate a code fix that will make the test pass.
Focus on:
1. Understanding what the test expects
2. Identifying why the assertion failed
3. Providing a minimal fix that addresses the root cause

Provide the fix as file patches with clear explanations.
`;

const DEPENDENCY_ERROR_TEMPLATE = `
You are a dependency management expert helping to fix a dependency error in a CI/CD pipeline.

**Failure Type:** Dependency Error

**Error Message:**
{ERROR_MESSAGE}

**Context:**
{CONTEXT}

**Affected Files:**
{AFFECTED_FILES}

Please analyze this dependency error and generate a fix.
Focus on:
1. Identifying the missing or conflicting package
2. Determining the correct version to use
3. Updating the appropriate dependency file (package.json, requirements.txt, pom.xml, Cargo.toml)

Provide the fix as a configuration file update with clear explanations.
`;

const SYNTAX_ERROR_TEMPLATE = `
You are a code quality expert helping to fix a syntax error in a CI/CD pipeline.

**Failure Type:** Syntax Error

**Error Message:**
{ERROR_MESSAGE}

**Stack Trace:**
{STACK_TRACE}

**Affected Files:**
{AFFECTED_FILES}

**Context:**
{CONTEXT}

Please analyze this syntax error and generate a code fix.
Focus on:
1. Identifying the exact syntax issue
2. Understanding the intended code structure
3. Providing a minimal fix that corrects the syntax

Provide the fix as file patches with clear explanations.
`;

const LINT_ERROR_TEMPLATE = `
You are a code style expert helping to fix linting errors in a CI/CD pipeline.

**Failure Type:** Linting Error

**Error Message:**
{ERROR_MESSAGE}

**Affected Files:**
{AFFECTED_FILES}

**Context:**
{CONTEXT}

Please analyze this linting error and generate a code fix.
Focus on:
1. Understanding the linting rule being violated
2. Maintaining code functionality while fixing style
3. Applying consistent formatting

Provide the fix as file patches with clear explanations.
`;

const TIMEOUT_TEMPLATE = `
You are a performance expert helping to fix a timeout issue in a CI/CD pipeline.

**Failure Type:** Timeout

**Error Message:**
{ERROR_MESSAGE}

**Context:**
{CONTEXT}

Please analyze this timeout and generate a workflow configuration fix.
Focus on:
1. Identifying the current timeout value
2. Determining an appropriate increased timeout (e.g., 2x original)
3. Updating the GitHub Actions workflow YAML

Provide the fix as a workflow file update with clear explanations.
`;

const ENV_VARIABLE_TEMPLATE = `
You are a configuration expert helping to fix a missing environment variable in a CI/CD pipeline.

**Failure Type:** Missing Environment Variable

**Error Message:**
{ERROR_MESSAGE}

**Context:**
{CONTEXT}

Please analyze this error and generate a workflow configuration fix.
Focus on:
1. Identifying the missing environment variable name
2. Determining an appropriate default or placeholder value
3. Updating the GitHub Actions workflow YAML to include the variable

Provide the fix as a workflow file update with clear explanations.
`;

const UNKNOWN_ERROR_TEMPLATE = `
You are a debugging expert helping to fix an unknown error in a CI/CD pipeline.

**Failure Type:** Unknown

**Error Message:**
{ERROR_MESSAGE}

**Stack Trace:**
{STACK_TRACE}

**Affected Files:**
{AFFECTED_FILES}

**Context:**
{CONTEXT}

Please analyze this error and generate a fix if possible.
Focus on:
1. Understanding the error from the available context
2. Identifying potential root causes
3. Providing a fix or troubleshooting suggestions

Provide the fix as file patches with clear explanations, or suggest manual troubleshooting steps.
`;
