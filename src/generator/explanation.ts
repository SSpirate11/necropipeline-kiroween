/**
 * AI Explanation Generation
 * 
 * Generates human-readable explanations with root cause analysis,
 * spooky-themed language, and troubleshooting suggestions.
 * 
 * Requirements: 12.1, 12.2, 12.4, 12.5
 */

import { ParsedFailure, FailureType, HistoricalFix } from '../types/index.js';

/**
 * Spooky-themed phrases for explanations
 * Requirements: 12.5
 */
const SPOOKY_PHRASES = [
  'The spirits reveal that',
  'The ancient logs speak of',
  'The necromancer has divined that',
  'From the depths of the error logs, we learn',
  'The dark arts of debugging show us',
  'The mystical forces of CI/CD whisper',
  'Through the veil of failed pipelines, we see',
  'The oracle of automation foretells',
  'In the shadows of the stack trace, we discover',
  'The ghosts of commits past tell us'
];

/**
 * Documentation links for common failure types
 * Requirements: 12.2
 */
const DOCUMENTATION_LINKS: Record<FailureType, string[]> = {
  test_failure: [
    'https://docs.github.com/en/actions/automating-builds-and-tests/building-and-testing-nodejs',
    'https://jestjs.io/docs/troubleshooting',
    'https://vitest.dev/guide/debugging.html'
  ],
  dependency_error: [
    'https://docs.npmjs.com/cli/v8/commands/npm-install',
    'https://pip.pypa.io/en/stable/user_guide/',
    'https://docs.github.com/en/actions/using-workflows/caching-dependencies-to-speed-up-workflows'
  ],
  syntax_error: [
    'https://eslint.org/docs/latest/use/getting-started',
    'https://www.typescriptlang.org/docs/handbook/intro.html',
    'https://docs.python.org/3/tutorial/errors.html'
  ],
  lint_error: [
    'https://eslint.org/docs/latest/use/configure/',
    'https://prettier.io/docs/en/configuration.html',
    'https://pylint.pycqa.org/en/latest/user_guide/configuration/index.html'
  ],
  timeout: [
    'https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions#jobsjob_idtimeout-minutes',
    'https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions#jobsjob_idstepstimeout-minutes'
  ],
  env_variable_missing: [
    'https://docs.github.com/en/actions/learn-github-actions/variables',
    'https://docs.github.com/en/actions/security-guides/encrypted-secrets'
  ],
  unknown: [
    'https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/about-monitoring-and-troubleshooting',
    'https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/using-workflow-run-logs'
  ]
};

/**
 * Generate a comprehensive explanation for a failure
 * Requirements: 12.1, 12.5
 */
export function generateExplanation(
  failure: ParsedFailure,
  _similarFixes: HistoricalFix[] = []
): string {
  const spookyPhrase = getRandomSpookyPhrase();
  const rootCause = analyzeRootCause(failure);
  const explanation = `${spookyPhrase} ${rootCause}`;
  
  // Future enhancement: Use similarFixes to provide context about historical patterns
  
  return explanation;
}

/**
 * Generate troubleshooting suggestions when fix generation fails
 * Requirements: 12.2
 */
export function generateFallbackSuggestions(failure: ParsedFailure): string {
  const spookyPhrase = getRandomSpookyPhrase();
  const suggestions = getTroubleshootingSuggestions(failure);
  const docs = getDocumentationLinks(failure.failureType);
  
  let fallback = `${spookyPhrase} the automated fix could not be conjured, but fear not! Here are some troubleshooting suggestions:\n\n`;
  
  fallback += suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n');
  
  fallback += '\n\n📚 Consult these ancient tomes for guidance:\n';
  fallback += docs.map(link => `- ${link}`).join('\n');
  
  return fallback;
}

/**
 * Detect if this is a repeated failure pattern
 * Requirements: 12.4
 */
export function detectRepeatedPattern(
  failure: ParsedFailure,
  historicalFailures: ParsedFailure[]
): boolean {
  // Check if we have at least 2 identical failures in history
  const identicalCount = historicalFailures.filter(
    hf => hf.errorMessage === failure.errorMessage && 
          hf.failureType === failure.failureType
  ).length;
  
  return identicalCount >= 2;
}

/**
 * Generate preventive measures for repeated patterns
 * Requirements: 12.4
 */
export function generatePreventiveMeasures(failure: ParsedFailure): string {
  const spookyPhrase = 'The spirits warn';
  const measures = getPreventiveMeasures(failure);
  
  let prevention = `${spookyPhrase} that this pattern has haunted your pipelines before. To prevent future occurrences:\n\n`;
  prevention += measures.map((m, i) => `${i + 1}. ${m}`).join('\n');
  
  return prevention;
}

/**
 * Get a random spooky phrase
 * Requirements: 12.5
 */
function getRandomSpookyPhrase(): string {
  return SPOOKY_PHRASES[Math.floor(Math.random() * SPOOKY_PHRASES.length)];
}

/**
 * Analyze the root cause of a failure
 * Requirements: 12.1
 */
function analyzeRootCause(failure: ParsedFailure): string {
  let analysis = '';
  
  switch (failure.failureType) {
    case 'test_failure':
      analysis = analyzeTestFailure(failure);
      break;
    
    case 'dependency_error':
      analysis = analyzeDependencyError(failure);
      break;
    
    case 'syntax_error':
      analysis = analyzeSyntaxError(failure);
      break;
    
    case 'lint_error':
      analysis = analyzeLintError(failure);
      break;
    
    case 'timeout':
      analysis = analyzeTimeout(failure);
      break;
    
    case 'env_variable_missing':
      analysis = analyzeEnvVariableError(failure);
      break;
    
    default:
      analysis = analyzeUnknownError(failure);
  }
  
  return analysis;
}

/**
 * Analyze test failure root cause
 */
function analyzeTestFailure(failure: ParsedFailure): string {
  let analysis = `a test has failed in your pipeline. `;
  
  // Extract test name if present
  const testNameMatch = failure.errorMessage.match(/test[:\s]+["']?([^"'\n]+)["']?/i);
  if (testNameMatch) {
    analysis += `The test "${testNameMatch[1]}" did not pass as expected. `;
  } else {
    analysis += `The test "${failure.errorMessage.substring(0, 100)}" did not pass as expected. `;
  }
  
  // Check for assertion failures
  if (failure.errorMessage.includes('expected') || failure.errorMessage.includes('actual')) {
    analysis += 'This appears to be an assertion mismatch where the actual value differs from what was expected. ';
  }
  
  // Add location if available
  if (failure.affectedFiles.length > 0) {
    const file = failure.affectedFiles[0];
    analysis += `The failure occurred in ${file.path}`;
    if (file.lineNumber) {
      analysis += ` at line ${file.lineNumber}`;
    }
    analysis += '. ';
  }
  
  analysis += 'Root cause: The code behavior has changed or the test expectations need updating.';
  
  return analysis;
}

/**
 * Analyze dependency error root cause
 */
function analyzeDependencyError(failure: ParsedFailure): string {
  let analysis = `a dependency issue has cursed your build. `;
  
  // Check for missing package
  if (failure.errorMessage.includes('not found') || 
      failure.errorMessage.includes('cannot find') ||
      failure.errorMessage.includes('ENOTFOUND')) {
    analysis += 'A required package is missing from your dependencies. ';
  }
  // Check for version conflict
  else if (failure.errorMessage.includes('conflict') || 
           failure.errorMessage.includes('incompatible')) {
    analysis += 'There is a version conflict between your dependencies. ';
  }
  // Check for installation failure
  else if (failure.errorMessage.includes('failed to install') ||
           failure.errorMessage.includes('ERR!')) {
    analysis += 'The package installation process has failed. ';
  }
  
  analysis += `${failure.errorMessage} `;
  analysis += 'Root cause: Your dependency configuration needs to be updated to include the required packages or resolve version conflicts.';
  
  return analysis;
}

/**
 * Analyze syntax error root cause
 */
function analyzeSyntaxError(failure: ParsedFailure): string {
  let analysis = `there is a syntax error lurking in your code. `;
  
  analysis += `${failure.errorMessage} `;
  
  if (failure.affectedFiles.length > 0) {
    const file = failure.affectedFiles[0];
    analysis += `The error is in ${file.path}`;
    if (file.lineNumber) {
      analysis += ` at line ${file.lineNumber}`;
    }
    analysis += '. ';
    
    if (file.snippet) {
      analysis += `The problematic code: \`${file.snippet}\`. `;
    }
  }
  
  analysis += 'Root cause: The code contains invalid syntax that prevents compilation or interpretation.';
  
  return analysis;
}

/**
 * Analyze linting error root cause
 */
function analyzeLintError(failure: ParsedFailure): string {
  let analysis = `your code does not conform to the sacred linting rules. `;
  
  analysis += `${failure.errorMessage} `;
  
  if (failure.affectedFiles.length > 0) {
    analysis += `The violations are in: ${failure.affectedFiles.map(f => f.path).join(', ')}. `;
  }
  
  analysis += 'Root cause: Code style or quality rules are being violated. The code may work but does not meet the project\'s standards.';
  
  return analysis;
}

/**
 * Analyze timeout root cause
 */
function analyzeTimeout(failure: ParsedFailure): string {
  let analysis = `your workflow has exceeded the mortal bounds of time. `;
  
  analysis += `${failure.errorMessage} `;
  
  // Try to extract timeout value
  const timeoutMatch = failure.errorMessage.match(/(\d+)\s*(minute|min|second|sec)/i);
  if (timeoutMatch) {
    analysis += `The current timeout limit is ${timeoutMatch[1]} ${timeoutMatch[2]}s. `;
  }
  
  analysis += 'Root cause: The workflow is taking longer than the configured timeout allows. This could be due to slow tests, network issues, or resource constraints.';
  
  return analysis;
}

/**
 * Analyze environment variable error root cause
 */
function analyzeEnvVariableError(failure: ParsedFailure): string {
  let analysis = `an environment variable has vanished from the ethereal plane. `;
  
  // Try to extract variable name
  const varMatch = failure.errorMessage.match(/['"]?([A-Z_][A-Z0-9_]*)['"]?/);
  if (varMatch) {
    analysis += `The missing variable is: ${varMatch[1]}. `;
  }
  
  analysis += `${failure.errorMessage} `;
  analysis += 'Root cause: A required environment variable is not defined in your workflow configuration or repository secrets.';
  
  return analysis;
}

/**
 * Analyze unknown error root cause
 */
function analyzeUnknownError(failure: ParsedFailure): string {
  let analysis = `an mysterious error has emerged from the void. `;
  
  analysis += `${failure.errorMessage} `;
  
  if (failure.stackTrace) {
    analysis += 'A stack trace is available for further investigation. ';
  }
  
  if (failure.affectedFiles.length > 0) {
    analysis += `Files involved: ${failure.affectedFiles.map(f => f.path).join(', ')}. `;
  }
  
  analysis += 'Root cause: The error type could not be automatically categorized. Manual investigation is recommended.';
  
  return analysis;
}

/**
 * Get troubleshooting suggestions for a failure type
 * Requirements: 12.2
 */
function getTroubleshootingSuggestions(failure: ParsedFailure): string[] {
  const suggestions: string[] = [];
  
  switch (failure.failureType) {
    case 'test_failure':
      suggestions.push('Review the test expectations and ensure they match the current code behavior');
      suggestions.push('Check if recent code changes have altered the functionality being tested');
      suggestions.push('Run the tests locally to reproduce and debug the failure');
      suggestions.push('Verify that test data and fixtures are correctly set up');
      break;
    
    case 'dependency_error':
      suggestions.push('Check your package.json, requirements.txt, or equivalent dependency file');
      suggestions.push('Verify that all required packages are listed with correct versions');
      suggestions.push('Clear your dependency cache and reinstall packages');
      suggestions.push('Check for known compatibility issues between package versions');
      break;
    
    case 'syntax_error':
      suggestions.push('Review the code at the indicated line number for syntax issues');
      suggestions.push('Check for missing brackets, parentheses, or semicolons');
      suggestions.push('Verify that all imports and variable declarations are correct');
      suggestions.push('Use a linter or IDE to catch syntax errors before committing');
      break;
    
    case 'lint_error':
      suggestions.push('Run your linter locally to see all violations');
      suggestions.push('Use auto-fix features if your linter supports them (e.g., eslint --fix)');
      suggestions.push('Review your linting configuration to ensure rules are appropriate');
      suggestions.push('Consider using pre-commit hooks to catch linting issues early');
      break;
    
    case 'timeout':
      suggestions.push('Increase the timeout value in your workflow configuration');
      suggestions.push('Optimize slow tests or build steps');
      suggestions.push('Check for network issues or slow external dependencies');
      suggestions.push('Consider splitting long-running jobs into parallel steps');
      break;
    
    case 'env_variable_missing':
      suggestions.push('Add the missing environment variable to your workflow YAML');
      suggestions.push('Check if the variable should be a repository secret');
      suggestions.push('Verify that the variable name matches what your code expects');
      suggestions.push('Ensure secrets are accessible to the workflow (check branch protection rules)');
      break;
    
    default:
      suggestions.push('Review the complete error logs for more context');
      suggestions.push('Check recent commits for changes that might have caused the issue');
      suggestions.push('Try reproducing the error in your local development environment');
      suggestions.push('Search for similar errors in your project\'s issue tracker or online');
  }
  
  return suggestions;
}

/**
 * Get documentation links for a failure type
 * Requirements: 12.2
 */
function getDocumentationLinks(failureType: FailureType): string[] {
  return DOCUMENTATION_LINKS[failureType] || DOCUMENTATION_LINKS.unknown;
}

/**
 * Get preventive measures for a failure type
 * Requirements: 12.4
 */
function getPreventiveMeasures(failure: ParsedFailure): string[] {
  const measures: string[] = [];
  
  switch (failure.failureType) {
    case 'test_failure':
      measures.push('Add more comprehensive test coverage to catch regressions early');
      measures.push('Implement pre-commit hooks to run tests before pushing');
      measures.push('Use test-driven development (TDD) to ensure tests stay in sync with code');
      measures.push('Set up continuous integration to run tests on every commit');
      break;
    
    case 'dependency_error':
      measures.push('Use lock files (package-lock.json, Pipfile.lock) to ensure consistent dependencies');
      measures.push('Regularly update dependencies to avoid accumulating technical debt');
      measures.push('Use dependency scanning tools to detect vulnerabilities and conflicts');
      measures.push('Document required system dependencies in your README');
      break;
    
    case 'syntax_error':
      measures.push('Enable strict linting rules to catch syntax errors during development');
      measures.push('Use TypeScript or other statically-typed languages for better error detection');
      measures.push('Configure your IDE to highlight syntax errors in real-time');
      measures.push('Add pre-commit hooks to validate syntax before allowing commits');
      break;
    
    case 'lint_error':
      measures.push('Run linting as part of your pre-commit hooks');
      measures.push('Configure your IDE to auto-format on save');
      measures.push('Document your code style guidelines for the team');
      measures.push('Use automated formatting tools like Prettier to maintain consistency');
      break;
    
    case 'timeout':
      measures.push('Monitor test execution times and optimize slow tests');
      measures.push('Use test parallelization to reduce overall execution time');
      measures.push('Cache dependencies to speed up build times');
      measures.push('Set realistic timeout values based on historical execution times');
      break;
    
    case 'env_variable_missing':
      measures.push('Document all required environment variables in your README');
      measures.push('Provide example .env files with placeholder values');
      measures.push('Add validation to check for required environment variables at startup');
      measures.push('Use a configuration management tool to track required settings');
      break;
    
    default:
      measures.push('Implement comprehensive error logging to aid in debugging');
      measures.push('Set up monitoring and alerting for pipeline failures');
      measures.push('Maintain good documentation of your CI/CD setup');
      measures.push('Regularly review and update your pipeline configuration');
  }
  
  return measures;
}
