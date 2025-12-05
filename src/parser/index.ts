/**
 * Log Parser Component
 * Extracts error messages and categorizes failures from CI/CD logs
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6
 */

import { Octokit } from '@octokit/rest';
import type {
  FailureEvent,
  ParsedFailure,
  AffectedFile,
  FailureType,
  LogParser as ILogParser,
} from '../types/index.js';
import { parseTestFailure } from './test-parser.js';
import { parseDependencyError } from './dependency-parser.js';
import { parseSyntaxError, syntaxErrorToAffectedFile } from './syntax-parser.js';

/**
 * Configuration for the Log Parser
 */
export interface LogParserConfig {
  githubToken: string;
}

/**
 * Error pattern matching result
 */
interface ErrorMatch {
  errorMessage: string;
  stackTrace?: string;
  context: string;
  affectedFiles: AffectedFile[];
}

/**
 * Log Parser implementation
 * Fetches logs from GitHub and extracts failure information
 */
export class LogParser implements ILogParser {
  private octokit: Octokit;

  constructor(config: LogParserConfig) {
    this.octokit = new Octokit({
      auth: config.githubToken,
    });
  }

  /**
   * Parse logs for a failure event
   * Requirements: 2.1, 2.2
   */
  async parseLogs(event: FailureEvent): Promise<ParsedFailure> {
    // Fetch logs from GitHub API
    const logs = await this.fetchWorkflowLogs(event);

    // Extract error information
    const errorMatch = this.extractErrors(logs);

    // Categorize the failure type
    const failureType = this.categorizeFailure(logs);

    return {
      eventId: event.id,
      repository: event.repository, // Include repository for context fetching
      failureType,
      errorMessage: errorMatch.errorMessage,
      stackTrace: errorMatch.stackTrace,
      affectedFiles: errorMatch.affectedFiles,
      context: errorMatch.context,
    };
  }

  /**
   * Fetch workflow run logs from GitHub API
   * Requirements: 2.1
   */
  private async fetchWorkflowLogs(event: FailureEvent): Promise<string> {
    const [owner, repo] = event.repository.split('/');

    try {
      // Get the list of jobs for this workflow run
      const { data: jobs } = await this.octokit.actions.listJobsForWorkflowRun({
        owner,
        repo,
        run_id: event.runId,
      });

      // Find the first failed job
      const failedJob = jobs.jobs.find(job => job.conclusion === 'failure');
      
      if (!failedJob) {
        throw new Error('No failed job found in workflow run');
      }

      // Collect all log output from failed steps
      let logs = '';
      
      // Get job logs by fetching the job details
      const { data: jobLogs } = await this.octokit.request('GET /repos/{owner}/{repo}/actions/jobs/{job_id}/logs', {
        owner,
        repo,
        job_id: failedJob.id,
      });

      logs = jobLogs as unknown as string;
      
      // If logs are empty or too short, add job step information
      if (!logs || logs.length < 50) {
        logs = (failedJob.steps || [])
          .filter(step => step.conclusion === 'failure')
          .map(step => `${step.name}: ${step.conclusion}`)
          .join('\n');
      }

      return logs || 'No log content available';
    } catch (error) {
      throw new Error(
        `Failed to fetch logs for run ${event.runId}: ${error}`
      );
    }
  }

  /**
   * Extract error messages, stack traces, and context from logs
   * Requirements: 2.2
   */
  private extractErrors(logs: string): ErrorMatch {
    // Common error markers
    const errorPatterns = [
      /ERROR[:\s]+(.+)/gi,
      /FAIL[:\s]+(.+)/gi,
      /Exception[:\s]+(.+)/gi,
      /Error[:\s]+(.+)/gi,
      /FAILED[:\s]+(.+)/gi,
      /\[error\][:\s]+(.+)/gi,
      /❌[:\s]+(.+)/gi,
    ];

    let errorMessage = '';
    let stackTrace: string | undefined;
    let context = '';
    const affectedFiles: AffectedFile[] = [];

    // Find first error match
    for (const pattern of errorPatterns) {
      const match = pattern.exec(logs);
      if (match) {
        errorMessage = match[1].trim();
        
        // Extract context (5 lines before and after)
        context = this.extractContext(logs, match.index, 5);
        
        // Try to extract stack trace
        stackTrace = this.extractStackTrace(logs, match.index);
        
        // Extract affected files from stack trace or context
        affectedFiles.push(...this.extractAffectedFiles(stackTrace || context));
        
        break;
      }
    }

    // If no error found, use a generic message
    if (!errorMessage) {
      errorMessage = 'Unknown error - no error markers found in logs';
      context = logs.slice(0, 500); // First 500 chars
    }

    // Try specialized parsers to enrich the data
    this.enrichWithSpecializedParsers(logs, affectedFiles);

    return {
      errorMessage,
      stackTrace,
      context,
      affectedFiles,
    };
  }

  /**
   * Enrich error data with specialized parsers
   * Requirements: 2.3, 2.4, 2.5
   */
  private enrichWithSpecializedParsers(
    logs: string,
    affectedFiles: AffectedFile[]
  ): void {
    // Try test failure parser
    const testInfo = parseTestFailure(logs);
    if (testInfo?.testFile) {
      affectedFiles.push({
        path: testInfo.testFile,
        lineNumber: testInfo.lineNumber,
        snippet: testInfo.testName,
      });
    }

    // Try syntax error parser
    const syntaxError = parseSyntaxError(logs);
    if (syntaxError) {
      affectedFiles.push(syntaxErrorToAffectedFile(syntaxError));
    }
  }

  /**
   * Extract surrounding context from logs
   * Requirements: 2.2
   */
  private extractContext(
    logs: string,
    errorIndex: number,
    lineCount: number
  ): string {
    const lines = logs.split('\n');
    let currentPos = 0;
    let errorLineIndex = 0;

    // Find the line number where error occurred
    for (let i = 0; i < lines.length; i++) {
      currentPos += lines[i].length + 1; // +1 for newline
      if (currentPos >= errorIndex) {
        errorLineIndex = i;
        break;
      }
    }

    // Extract lines around the error
    const startLine = Math.max(0, errorLineIndex - lineCount);
    const endLine = Math.min(lines.length, errorLineIndex + lineCount + 1);

    return lines.slice(startLine, endLine).join('\n');
  }

  /**
   * Extract multi-line stack traces
   * Requirements: 2.2
   */
  private extractStackTrace(logs: string, errorIndex: number): string | undefined {
    const lines = logs.split('\n');
    let currentPos = 0;
    let errorLineIndex = 0;

    // Find the line number where error occurred
    for (let i = 0; i < lines.length; i++) {
      currentPos += lines[i].length + 1;
      if (currentPos >= errorIndex) {
        errorLineIndex = i;
        break;
      }
    }

    // Stack trace patterns (lines starting with "at", spaces, or file paths)
    const stackTracePattern = /^\s+(at\s+|\.{0,2}\/|[A-Z]:\\)/;
    const stackLines: string[] = [];

    // Collect consecutive stack trace lines
    for (let i = errorLineIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      if (stackTracePattern.test(line)) {
        stackLines.push(line);
      } else if (stackLines.length > 0) {
        // Stop when we hit a non-stack-trace line
        break;
      }
    }

    return stackLines.length > 0 ? stackLines.join('\n') : undefined;
  }

  /**
   * Extract affected files from stack trace or context
   * Requirements: 2.2
   */
  private extractAffectedFiles(text: string): AffectedFile[] {
    const files: AffectedFile[] = [];
    
    // File path patterns with line numbers
    const filePatterns = [
      // Unix-style paths with line numbers: /path/to/file.js:123
      /([\/\w\-\.]+\.(js|ts|py|java|rb|go|rs|cpp|c|h|jsx|tsx)):(\d+)/g,
      // Windows-style paths: C:\path\to\file.js:123
      /([A-Z]:\\[\w\-\\.\\]+):(\d+)/g,
      // Relative paths: ./src/file.js:123 or ../file.js:123
      /(\.{1,2}\/[\w\-\/\.]+\.(js|ts|py|java|rb|go|rs|cpp|c|h|jsx|tsx)):(\d+)/g,
    ];

    for (const pattern of filePatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        files.push({
          path: match[1],
          lineNumber: parseInt(match[match.length - 1], 10),
        });
      }
    }

    return files;
  }

  /**
   * Categorize failure type based on error patterns
   * Requirements: 2.6
   */
  private categorizeFailure(logs: string): FailureType {
    // Use specialized parsers first for more accurate categorization
    // Order matters: Check more specific types before generic ones
    
    // Lint error patterns (most specific - check FIRST)
    if (this.isLintError(logs)) {
      return 'lint_error';
    }

    // Syntax error patterns - check with specialized parser
    if (parseSyntaxError(logs) || this.isSyntaxError(logs)) {
      return 'syntax_error';
    }

    // Dependency error patterns - check with specialized parser
    if (parseDependencyError(logs) || this.isDependencyError(logs)) {
      return 'dependency_error';
    }

    // Test failure patterns - check with specialized parser (more generic)
    if (parseTestFailure(logs) || this.isTestFailure(logs)) {
      return 'test_failure';
    }

    // Timeout patterns
    if (this.isTimeout(logs)) {
      return 'timeout';
    }

    // Environment variable missing patterns
    if (this.isEnvVariableMissing(logs)) {
      return 'env_variable_missing';
    }

    // Default to unknown - handle gracefully
    return 'unknown';
  }

  /**
   * Check if failure is a test failure
   * Requirements: 2.3, 2.6
   */
  private isTestFailure(logs: string): boolean {
    const testPatterns = [
      /FAIL\s+.*\.test\./i,
      /FAIL\s+.*\.spec\./i,
      /Test.*failed/i,
      /\d+\s+failing/i,
      /AssertionError/i,
      /Expected.*to\s+(equal|be|match)/i,
      /jest/i,
      /pytest/i,
      /mocha/i,
      /jasmine/i,
      /FAILED.*test_/i,
    ];

    return testPatterns.some((pattern) => pattern.test(logs));
  }

  /**
   * Check if failure is a dependency error
   * Requirements: 2.4, 2.6
   */
  private isDependencyError(logs: string): boolean {
    const dependencyPatterns = [
      /npm ERR!/i,
      /pip.*error/i,
      /Could not find.*package/i,
      /Module not found/i,
      /Cannot find module/i,
      /No module named/i,
      /Unresolved dependency/i,
      /Package.*not found/i,
      /maven.*error/i,
      /cargo.*error/i,
      /Failed to resolve/i,
      /dependency.*conflict/i,
    ];

    return dependencyPatterns.some((pattern) => pattern.test(logs));
  }

  /**
   * Check if failure is a syntax error
   * Requirements: 2.5, 2.6
   */
  private isSyntaxError(logs: string): boolean {
    const syntaxPatterns = [
      /SyntaxError/i,
      /Unexpected token/i,
      /Parse error/i,
      /Invalid syntax/i,
      /Syntax error/i,
      /Expected.*but found/i,
    ];

    return syntaxPatterns.some((pattern) => pattern.test(logs));
  }

  /**
   * Check if failure is a lint error
   * Requirements: 2.6
   */
  private isLintError(logs: string): boolean {
    const lintPatterns = [
      /eslint/i,
      /tslint/i,
      /pylint/i,
      /rubocop/i,
      /checkstyle/i,
      /Linting.*failed/i,
      /lint.*error/i,
    ];

    return lintPatterns.some((pattern) => pattern.test(logs));
  }

  /**
   * Check if failure is a timeout
   * Requirements: 2.6
   */
  private isTimeout(logs: string): boolean {
    const timeoutPatterns = [
      /timeout/i,
      /timed out/i,
      /exceeded.*time/i,
      /time limit exceeded/i,
    ];

    return timeoutPatterns.some((pattern) => pattern.test(logs));
  }

  /**
   * Check if failure is due to missing environment variable
   * Requirements: 2.6
   */
  private isEnvVariableMissing(logs: string): boolean {
    const envPatterns = [
      /environment variable.*not set/i,
      /missing.*environment variable/i,
      /undefined.*environment/i,
      /env.*not found/i,
      /required.*env/i,
    ];

    return envPatterns.some((pattern) => pattern.test(logs));
  }
}

/**
 * Create a new LogParser instance
 */
export function createLogParser(config: LogParserConfig): LogParser {
  return new LogParser(config);
}
