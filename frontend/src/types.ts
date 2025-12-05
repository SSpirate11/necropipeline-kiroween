export type FailureType = 
  | 'test_failure'
  | 'dependency_error'
  | 'syntax_error'
  | 'lint_error'
  | 'timeout'
  | 'env_variable_missing'
  | 'unknown';

export type FailureStatus = 
  | 'pending' 
  | 'parsing' 
  | 'fixing' 
  | 'pr_created' 
  | 'resurrected' 
  | 'failed';

export interface FailureEvent {
  id: string;
  repository: string;
  workflowName: string;
  runId: number;
  commitSha: string;
  failureTime: Date;
  status: FailureStatus;
}

export interface ParsedFailure {
  eventId: string;
  failureType: FailureType;
  errorMessage: string;
  stackTrace?: string;
  context: string;
}

export interface GeneratedFix {
  id: string;
  failureId: string;
  explanation: string;
  confidenceScore: number;
}

export interface PullRequest {
  url: string;
  number: number;
  branchName: string;
  title: string;
  body: string;
}

export interface FailureWithStatus extends FailureEvent {
  parsedFailure?: ParsedFailure;
  generatedFix?: GeneratedFix;
  pullRequest?: PullRequest;
  resurrectionTime?: Date;
}

export interface Statistics {
  totalFailures: number;
  totalResurrections: number;
  successRate: number;
  averageTimeToFix: number;
  failureTypeBreakdown: Record<FailureType, number>;
}

export interface LeaderboardEntry {
  repository: string;
  resurrections: number;
  successRate: number;
  badge: string;
}

export interface StatusUpdate {
  type: 'failure_detected' | 'parsing_complete' | 'fix_generated' | 'pr_created' | 'resurrected';
  eventId: string;
  data: unknown;
}
