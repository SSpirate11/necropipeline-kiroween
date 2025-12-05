/**
 * Core TypeScript type definitions for NecroPipeline
 */

// ============================================================================
// Enums and Type Unions
// ============================================================================

/**
 * Categorization of pipeline failure types
 */
export type FailureType =
  | 'test_failure'
  | 'dependency_error'
  | 'syntax_error'
  | 'lint_error'
  | 'timeout'
  | 'env_variable_missing'
  | 'unknown';

/**
 * Status of a failure event through the resurrection pipeline
 */
export type FailureStatus =
  | 'pending'
  | 'parsing'
  | 'fixing'
  | 'pr_created'
  | 'resurrected'
  | 'failed';

/**
 * Status of pull request checks
 */
export type PRCheckStatus = 'pending' | 'success' | 'failure';

/**
 * Types of status updates emitted by the system
 */
export type StatusUpdateType =
  | 'failure_detected'
  | 'parsing_complete'
  | 'fix_generated'
  | 'pr_created'
  | 'resurrected';

// ============================================================================
// Core Data Models
// ============================================================================

/**
 * Represents a detected pipeline failure event
 * Requirements: 1.4
 */
export interface FailureEvent {
  id: string;
  repository: string;
  workflowName: string;
  runId: number;
  commitSha: string;
  failureTime: Date;
  status: FailureStatus;
}

/**
 * GitHub webhook payload structure for workflow runs
 * Requirements: 1.2
 */
export interface GitHubWebhookPayload {
  action: string;
  workflow_run: {
    id: number;
    name: string;
    conclusion: string;
    repository: {
      full_name: string;
    };
    head_sha: string;
  };
}

/**
 * Information about a file affected by a failure
 * Requirements: 2.6
 */
export interface AffectedFile {
  path: string;
  lineNumber?: number;
  snippet?: string;
}

/**
 * Parsed failure information extracted from logs
 * Requirements: 2.6
 */
export interface ParsedFailure {
  id?: string; // Added after saving to database
  eventId: string;
  repository?: string; // Repository in format "owner/repo" - added for context fetching
  failureType: FailureType;
  errorMessage: string;
  stackTrace?: string;
  affectedFiles: AffectedFile[];
  context: string;
}

/**
 * A patch to be applied to a single file
 * Requirements: 3.6, 4.6
 */
export interface FilePatch {
  path: string;
  oldContent: string;
  newContent: string;
  diffPreview: string;
}

/**
 * AI-generated fix for a pipeline failure
 * Requirements: 3.6
 */
export interface GeneratedFix {
  id: string;
  failureId: string;
  patches: FilePatch[];
  explanation: string;
  confidenceScore: number;
  aiPrompt: string;
}

/**
 * Historical fix pattern for learning
 * Requirements: 9.1
 */
export interface HistoricalFix {
  failurePattern: string;
  fixPattern: string;
  successRate: number;
  usageCount: number;
}

/**
 * Pull request information
 * Requirements: 4.6
 */
export interface PullRequest {
  url: string;
  number: number;
  branchName: string;
  title: string;
  body: string;
}

/**
 * Status of a pull request
 * Requirements: 4.6
 */
export interface PRStatus {
  merged: boolean;
  closed: boolean;
  checksStatus: PRCheckStatus;
}

/**
 * Complete failure information with all associated data
 * Requirements: 1.4, 2.6, 3.6, 4.6
 */
export interface FailureWithStatus extends FailureEvent {
  parsedFailure?: ParsedFailure;
  generatedFix?: GeneratedFix;
  pullRequest?: PullRequest;
  resurrectionTime?: Date;
}

// ============================================================================
// Statistics and Dashboard Models
// ============================================================================

/**
 * System-wide statistics
 * Requirements: 5.2, 5.3
 */
export interface Statistics {
  totalFailures: number;
  totalResurrections: number;
  successRate: number;
  averageTimeToFix: number;
  failureTypeBreakdown: Record<FailureType, number>;
}

/**
 * Repository leaderboard entry
 * Requirements: 5.3
 */
export interface LeaderboardEntry {
  repository: string;
  resurrections: number;
  successRate: number;
  badge: string;
}

/**
 * Real-time status update
 * Requirements: 5.5
 */
export interface StatusUpdate {
  type: StatusUpdateType;
  eventId: string;
  data: any;
}

// ============================================================================
// Component Interfaces
// ============================================================================

/**
 * Pipeline Monitor component interface
 * Requirements: 1.1, 1.2, 1.3, 1.4
 */
export interface PipelineMonitor {
  start(): Promise<void>;
  stop(): Promise<void>;
  handleWebhook(payload: GitHubWebhookPayload): Promise<void>;
  pollForFailures(): Promise<FailureEvent[]>;
}

/**
 * Log Parser component interface
 * Requirements: 2.1, 2.2, 2.6
 */
export interface LogParser {
  parseLogs(event: FailureEvent): Promise<ParsedFailure>;
}

/**
 * Fix Generator component interface
 * Requirements: 3.1, 3.6, 9.1, 9.2
 */
export interface FixGenerator {
  generateFix(failure: ParsedFailure): Promise<GeneratedFix>;
  recordOutcome(fixId: string, success: boolean): Promise<void>;
  getSimilarFixes(failure: ParsedFailure): Promise<HistoricalFix[]>;
}

/**
 * PR Automator component interface
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 */
export interface PRAutomator {
  createResurrectionPR(
    fix: GeneratedFix,
    event: FailureEvent
  ): Promise<PullRequest>;
  checkPRStatus(prUrl: string): Promise<PRStatus>;
}

/**
 * Dashboard API interface
 * Requirements: 5.1, 5.2, 5.3, 5.5
 */
export interface DashboardAPI {
  getFailures(limit: number, offset: number): Promise<FailureWithStatus[]>;
  getStatistics(): Promise<Statistics>;
  getLeaderboard(): Promise<LeaderboardEntry[]>;
  subscribeToUpdates(callback: (update: StatusUpdate) => void): void;
}

// ============================================================================
// Configuration Models
// ============================================================================

/**
 * System configuration
 * Requirements: 6.1, 6.2, 6.5
 */
export interface SystemConfig {
  githubToken: string;
  webhookSecret?: string;
  pollingEnabled: boolean;
  pollingInterval: number;
  monitoredRepositories?: string[]; // List of repositories to monitor in format: owner/repo
  databasePath: string;
  port: number;
  logLevel: string;
  aiProvider: 'openai' | 'gemini' | 'none';
  openaiApiKey?: string;
  openaiModel?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}

/**
 * Retry configuration for exponential backoff
 * Requirements: 8.4
 */
export interface RetryConfig {
  initialDelay: number;
  multiplier: number;
  maxRetries: number;
  jitterMs: number;
}

/**
 * Circuit breaker configuration
 * Requirements: 8.4
 */
export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  successThreshold: number;
}
