# NecroPipeline Design Document

## Overview

NecroPipeline is an AI-powered CI/CD resurrection system that automatically detects GitHub Actions pipeline failures, analyzes logs, generates fixes using AI, and submits pull requests to resurrect failed pipelines. The system operates autonomously, learns from successful fixes, and provides an immersive Halloween-themed experience with gamification elements.

The system is built around five core components:
1. **Pipeline Monitor** - Detects failures via webhooks or polling
2. **Log Parser** - Extracts error messages and categorizes failures
3. **Fix Generator** - Uses AI to generate code/config fixes
4. **PR Automator** - Creates branches and submits pull requests
5. **Resurrection Dashboard** - Provides spooky-themed UI with statistics and animations

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        GitHub Actions                        │
│                    (Workflow Executions)                     │
└────────────────┬────────────────────────────────────────────┘
                 │ Webhooks / API Polling
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                     Pipeline Monitor                         │
│              (Kiro Agent Hook - on event)                    │
└────────────────┬────────────────────────────────────────────┘
                 │ Failure Events
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                        Log Parser                            │
│         (Extract errors, categorize failures)                │
└────────────────┬────────────────────────────────────────────┘
                 │ Parsed Failure Data
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                      Fix Generator                           │
│        (AI-powered fix generation with learning)             │
└────────────────┬────────────────────────────────────────────┘
                 │ Fix Patches
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                      PR Automator                            │
│         (Create branch, apply patch, submit PR)              │
└────────────────┬────────────────────────────────────────────┘
                 │ PR Created
                 ▼
┌─────────────────────────────────────────────────────────────┐
│                  Resurrection Dashboard                      │
│        (Spooky UI with stats and animations)                 │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

- **Runtime**: Node.js with TypeScript
- **Web Framework**: Express.js for webhook endpoints and API
- **Frontend**: React with spooky CSS animations
- **Database**: SQLite for persistence (simple, file-based)
- **GitHub Integration**: Octokit (GitHub REST API client)
- **AI Integration**: Kiro AI agent for fix generation
- **Testing**: Vitest for unit tests, fast-check for property-based testing

### Kiro Integration Points

1. **Agent Hooks**:
   - Webhook event hook: Triggers on GitHub webhook receipt
   - Polling hook: Triggers on schedule to check for failures
   - Fix generation hook: Triggers AI agent with failure context

2. **Steering Documents**:
   - `fix-generation-prompts.md`: Templates for AI fix generation
   - `failure-patterns.md`: Common failure patterns and solutions
   - `code-style-guide.md`: Project-specific coding standards

3. **Specs**:
   - Log parsing patterns defined in spec format
   - Failure categorization rules
   - Fix validation criteria

## Components and Interfaces

### 1. Pipeline Monitor

**Responsibilities**:
- Accept GitHub Actions webhooks for workflow completion events
- Poll GitHub Actions API for workflow runs (fallback mode)
- Queue failure events for processing
- Persist events to database

**Interfaces**:

```typescript
interface PipelineMonitor {
  // Start monitoring (webhooks or polling)
  start(): Promise<void>;
  
  // Stop monitoring
  stop(): Promise<void>;
  
  // Handle incoming webhook
  handleWebhook(payload: GitHubWebhookPayload): Promise<void>;
  
  // Poll for failures (if webhooks not available)
  pollForFailures(): Promise<FailureEvent[]>;
}

interface FailureEvent {
  id: string;
  repository: string;
  workflowName: string;
  runId: number;
  commitSha: string;
  failureTime: Date;
  status: 'pending' | 'parsing' | 'fixing' | 'pr_created' | 'resurrected' | 'failed';
}

interface GitHubWebhookPayload {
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
```

### 2. Log Parser

**Responsibilities**:
- Fetch workflow run logs from GitHub API
- Extract error messages, stack traces, and context
- Categorize failure types
- Identify specific failure locations (file, line number)

**Interfaces**:

```typescript
interface LogParser {
  // Parse logs for a failure event
  parseLogs(event: FailureEvent): Promise<ParsedFailure>;
}

interface ParsedFailure {
  eventId: string;
  failureType: FailureType;
  errorMessage: string;
  stackTrace?: string;
  affectedFiles: AffectedFile[];
  context: string; // Surrounding log context
}

type FailureType = 
  | 'test_failure'
  | 'dependency_error'
  | 'syntax_error'
  | 'lint_error'
  | 'timeout'
  | 'env_variable_missing'
  | 'unknown';

interface AffectedFile {
  path: string;
  lineNumber?: number;
  snippet?: string; // Code snippet around error
}
```

### 3. Fix Generator

**Responsibilities**:
- Construct AI prompts with failure context
- Generate fix patches using Kiro AI agent
- Validate generated fixes
- Learn from successful/failed resurrections
- Calculate confidence scores

**Interfaces**:

```typescript
interface FixGenerator {
  // Generate fix for parsed failure
  generateFix(failure: ParsedFailure): Promise<GeneratedFix>;
  
  // Record fix outcome for learning
  recordOutcome(fixId: string, success: boolean): Promise<void>;
  
  // Get similar past fixes
  getSimilarFixes(failure: ParsedFailure): Promise<HistoricalFix[]>;
}

interface GeneratedFix {
  id: string;
  failureId: string;
  patches: FilePatch[];
  explanation: string; // Human-readable explanation
  confidenceScore: number; // 0-1 based on learning
  aiPrompt: string; // Prompt used for generation
}

interface FilePatch {
  path: string;
  oldContent: string;
  newContent: string;
  diffPreview: string;
}

interface HistoricalFix {
  failurePattern: string;
  fixPattern: string;
  successRate: number;
  usageCount: number;
}
```

### 4. PR Automator

**Responsibilities**:
- Create new branch from failed commit
- Apply fix patches to files
- Commit changes with descriptive messages
- Create pull request with details
- Add labels and metadata

**Interfaces**:

```typescript
interface PRAutomator {
  // Create PR with fix
  createResurrectionPR(fix: GeneratedFix, event: FailureEvent): Promise<PullRequest>;
  
  // Check PR status
  checkPRStatus(prUrl: string): Promise<PRStatus>;
}

interface PullRequest {
  url: string;
  number: number;
  branchName: string;
  title: string;
  body: string;
}

interface PRStatus {
  merged: boolean;
  closed: boolean;
  checksStatus: 'pending' | 'success' | 'failure';
}
```

### 5. Resurrection Dashboard

**Responsibilities**:
- Display failure and resurrection history
- Show real-time status updates
- Render spooky animations and effects
- Display statistics and leaderboards
- Provide AI explanations

**Interfaces**:

```typescript
interface DashboardAPI {
  // Get recent failures
  getFailures(limit: number, offset: number): Promise<FailureWithStatus[]>;
  
  // Get statistics
  getStatistics(): Promise<Statistics>;
  
  // Get leaderboard
  getLeaderboard(): Promise<LeaderboardEntry[]>;
  
  // Subscribe to real-time updates
  subscribeToUpdates(callback: (update: StatusUpdate) => void): void;
}

interface FailureWithStatus extends FailureEvent {
  parsedFailure?: ParsedFailure;
  generatedFix?: GeneratedFix;
  pullRequest?: PullRequest;
  resurrectionTime?: Date;
}

interface Statistics {
  totalFailures: number;
  totalResurrections: number;
  successRate: number;
  averageTimeToFix: number; // milliseconds
  failureTypeBreakdown: Record<FailureType, number>;
}

interface LeaderboardEntry {
  repository: string;
  resurrections: number;
  successRate: number;
  badge: string; // e.g., "Master Necromancer"
}

interface StatusUpdate {
  type: 'failure_detected' | 'parsing_complete' | 'fix_generated' | 'pr_created' | 'resurrected';
  eventId: string;
  data: any;
}
```

## Data Models

### Database Schema

```sql
-- Failure events
CREATE TABLE failure_events (
  id TEXT PRIMARY KEY,
  repository TEXT NOT NULL,
  workflow_name TEXT NOT NULL,
  run_id INTEGER NOT NULL,
  commit_sha TEXT NOT NULL,
  failure_time DATETIME NOT NULL,
  status TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Parsed failures
CREATE TABLE parsed_failures (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  failure_type TEXT NOT NULL,
  error_message TEXT NOT NULL,
  stack_trace TEXT,
  context TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES failure_events(id)
);

-- Affected files
CREATE TABLE affected_files (
  id TEXT PRIMARY KEY,
  parsed_failure_id TEXT NOT NULL,
  file_path TEXT NOT NULL,
  line_number INTEGER,
  snippet TEXT,
  FOREIGN KEY (parsed_failure_id) REFERENCES parsed_failures(id)
);

-- Generated fixes
CREATE TABLE generated_fixes (
  id TEXT PRIMARY KEY,
  failure_id TEXT NOT NULL,
  explanation TEXT NOT NULL,
  confidence_score REAL NOT NULL,
  ai_prompt TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (failure_id) REFERENCES parsed_failures(id)
);

-- File patches
CREATE TABLE file_patches (
  id TEXT PRIMARY KEY,
  fix_id TEXT NOT NULL,
  file_path TEXT NOT NULL,
  old_content TEXT NOT NULL,
  new_content TEXT NOT NULL,
  diff_preview TEXT NOT NULL,
  FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
);

-- Pull requests
CREATE TABLE pull_requests (
  id TEXT PRIMARY KEY,
  fix_id TEXT NOT NULL,
  url TEXT NOT NULL,
  pr_number INTEGER NOT NULL,
  branch_name TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
);

-- Learning data
CREATE TABLE fix_outcomes (
  id TEXT PRIMARY KEY,
  fix_id TEXT NOT NULL,
  success BOOLEAN NOT NULL,
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (fix_id) REFERENCES generated_fixes(id)
);

-- Historical patterns for learning
CREATE TABLE fix_patterns (
  id TEXT PRIMARY KEY,
  failure_pattern TEXT NOT NULL,
  fix_pattern TEXT NOT NULL,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  last_used DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 
Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Webhook payload extraction completeness
*For any* valid GitHub Actions webhook payload, extracting event data should produce a FailureEvent containing workflow name, repository, commit SHA, and failure timestamp.
**Validates: Requirements 1.2**

### Property 2: Queue integrity under concurrent failures
*For any* set of failure events added to the queue, all events should be retrievable from the queue with no duplicates or losses.
**Validates: Requirements 1.3**

### Property 3: Event persistence round-trip
*For any* failure event, persisting it to storage and then retrieving it should produce an equivalent event with all fields intact.
**Validates: Requirements 1.4**

### Property 4: Log error extraction completeness
*For any* log string containing error markers (ERROR, FAIL, Exception), parsing should extract at least one error message and its context.
**Validates: Requirements 2.2**

### Property 5: Test failure component extraction
*For any* log containing test failure patterns, parsing should extract test name, assertion type, and expected/actual values when present.
**Validates: Requirements 2.3**

### Property 6: Dependency error parsing
*For any* log containing dependency error patterns (npm ERR!, pip error, etc.), parsing should extract package name and version information.
**Validates: Requirements 2.4**

### Property 7: Syntax error location extraction
*For any* log containing syntax error patterns, parsing should extract file path, line number, and error description.
**Validates: Requirements 2.5**

### Property 8: Failure type categorization completeness
*For any* parsed log, the categorization should return exactly one valid FailureType from the defined set.
**Validates: Requirements 2.6**

### Property 9: AI prompt construction completeness
*For any* parsed failure, the generated AI prompt should contain the error message, failure type, and at least one affected file path.
**Validates: Requirements 3.1**

### Property 10: Dependency fix format validity
*For any* generated dependency fix, the output should be valid JSON or YAML and contain the required package name.
**Validates: Requirements 3.3**

### Property 11: Syntax fix validity
*For any* generated syntax fix, the output code should pass syntax validation for its target language.
**Validates: Requirements 3.4**

### Property 12: Fix patch syntax validation
*For any* generated fix patch, validating it against the target file type should succeed without syntax errors.
**Validates: Requirements 3.5**

### Property 13: Patch application correctness
*For any* file content and valid patch, applying the patch should produce content that differs from the original in exactly the specified locations.
**Validates: Requirements 4.2**

### Property 14: PR title informativeness
*For any* failure type and affected component, the generated PR title should contain both the failure type name and component identifier.
**Validates: Requirements 4.3**

### Property 15: PR body completeness
*For any* failure data, the generated PR body should contain sections for original error, root cause, and applied fix.
**Validates: Requirements 4.4**

### Property 16: PR label correctness
*For any* failure category, the generated labels should include "automated-fix" and a category-specific label.
**Validates: Requirements 4.5**

### Property 17: PR URL persistence
*For any* failure event with a created PR, retrieving the event from storage should return the PR URL.
**Validates: Requirements 4.6**

### Property 18: Time-based failure filtering
*For any* set of failure events with various timestamps, filtering for the past 30 days should return only events within that range.
**Validates: Requirements 5.1**

### Property 19: Failure display completeness
*For any* failure record, the rendered output should contain workflow name, repository, failure time, failure type, and status.
**Validates: Requirements 5.2**

### Property 20: Resurrected pipeline display completeness
*For any* failure with resurrection status, the rendered output should contain PR link and resurrection timestamp.
**Validates: Requirements 5.3**

### Property 21: Real-time update delivery
*For any* status update event emitted, all active subscribers should receive the update within their callback.
**Validates: Requirements 5.5**

### Property 22: GitHub token validation
*For any* configuration with a GitHub token, validation should accept tokens with valid format and reject malformed tokens.
**Validates: Requirements 6.1**

### Property 23: Configuration error messaging
*For any* invalid configuration input, the system should return an error message describing the specific validation failure.
**Validates: Requirements 6.4**

### Property 24: Polling interval validation
*For any* polling interval value, validation should accept values between 30 and 300 seconds and reject values outside this range.
**Validates: Requirements 6.5**

### Property 25: Dependency configuration format validity
*For any* generated dependency fix, the output should be parseable as valid package.json, requirements.txt, or equivalent format.
**Validates: Requirements 7.2**

### Property 26: Linting fix validity
*For any* generated linting fix, the output code should pass the project's linting rules.
**Validates: Requirements 7.3**

### Property 27: Environment variable configuration validity
*For any* generated environment variable fix, the output should be valid YAML and contain the required variable definition.
**Validates: Requirements 7.4**

### Property 28: Timeout configuration validity
*For any* generated timeout fix, the output should be valid YAML and the timeout value should be greater than the original.
**Validates: Requirements 7.5**

### Property 29: Error isolation
*For any* sequence of failure events where one fails during processing, the subsequent events should still be processed successfully.
**Validates: Requirements 8.3**

### Property 30: Exponential backoff pattern
*For any* sequence of retry attempts, the delay between attempts should follow an exponential growth pattern.
**Validates: Requirements 8.4**

### Property 31: State persistence across restarts
*For any* set of unprocessed events in the queue, restarting the system should preserve all events in the queue.
**Validates: Requirements 8.5**

### Property 32: Outcome recording round-trip
*For any* fix outcome (success or failure), recording it and then retrieving it should return the same outcome data.
**Validates: Requirements 9.1**

### Property 33: Historical fix retrieval
*For any* failure with similar patterns in history, querying for similar fixes should return at least one historical match when matches exist.
**Validates: Requirements 9.2**

### Property 34: Failed fix marking
*For any* fix that fails, marking it as unsuccessful should update its status in storage to reflect the failure.
**Validates: Requirements 9.3**

### Property 35: Confidence score calculation
*For any* failure type with historical data, the confidence score should equal the success rate (successes / total attempts).
**Validates: Requirements 9.4**

### Property 36: Confidence score display
*For any* resurrection attempt, the rendered output should include a numeric confidence score between 0 and 1.
**Validates: Requirements 9.5**

### Property 37: Success notification generation
*For any* successful resurrection, the system should generate a notification containing themed phrases like "risen from the dead" or "necromancer's spell succeeded".
**Validates: Requirements 10.1**

### Property 38: Progress event emission
*For any* fix generation in progress, the system should emit at least one progress event before completion.
**Validates: Requirements 10.3**

### Property 39: Themed failure message generation
*For any* failed resurrection, the system should generate a message containing themed phrases like "dark magic" or "spell failed".
**Validates: Requirements 10.4**

### Property 40: Statistics calculation correctness
*For any* set of failure events, the calculated statistics should accurately reflect total count, success count, and average time.
**Validates: Requirements 11.1**

### Property 41: Leaderboard sorting
*For any* set of repositories with resurrection counts, the leaderboard should be sorted in descending order by resurrection count.
**Validates: Requirements 11.2**

### Property 42: Failure type aggregation
*For any* set of failures, the aggregated counts by failure type should sum to the total number of failures.
**Validates: Requirements 11.3**

### Property 43: Badge assignment correctness
*For any* repository with resurrection count above a threshold, the system should assign the appropriate themed badge.
**Validates: Requirements 11.4**

### Property 44: Statistics export format validity
*For any* statistics data, the exported JSON should be valid and parseable, containing all required fields.
**Validates: Requirements 11.5**

### Property 45: Explanation generation
*For any* parsed failure, the system should generate a non-empty human-readable explanation.
**Validates: Requirements 12.1**

### Property 46: Fallback suggestions provision
*For any* failure where fix generation fails, the system should provide at least one troubleshooting suggestion.
**Validates: Requirements 12.2**

### Property 47: Explanation display completeness
*For any* failure with an explanation, the rendered output should contain both the AI explanation and technical error logs.
**Validates: Requirements 12.3**

### Property 48: Pattern identification
*For any* set of failures with identical error messages, the system should identify them as a pattern.
**Validates: Requirements 12.4**

### Property 49: Themed explanation language
*For any* generated explanation, the text should contain at least one spooky-themed phrase like "spirits reveal" or "ancient logs speak".
**Validates: Requirements 12.5**

## Error Handling

### Error Categories

1. **External Service Errors**
   - GitHub API rate limiting
   - GitHub API unavailability
   - Network timeouts
   - Authentication failures

2. **Processing Errors**
   - Log parsing failures (malformed logs)
   - AI generation timeouts
   - Invalid fix patches
   - Syntax validation failures

3. **Storage Errors**
   - Database connection failures
   - Disk space exhaustion
   - Data corruption

4. **Configuration Errors**
   - Invalid GitHub tokens
   - Missing required configuration
   - Invalid polling intervals

### Error Handling Strategies

**Retry with Exponential Backoff**:
- Applied to: GitHub API calls, AI generation
- Pattern: Initial delay 1s, multiply by 2 each retry, max 5 retries
- Jitter: Add random 0-500ms to prevent thundering herd

**Graceful Degradation**:
- If AI generation fails: Provide manual troubleshooting suggestions
- If PR creation fails: Log fix for manual application
- If webhook fails: Fall back to polling mode

**Circuit Breaker**:
- Track failure rates for external services
- Open circuit after 5 consecutive failures
- Half-open after 60 seconds to test recovery
- Close circuit after 3 consecutive successes

**Dead Letter Queue**:
- Events that fail processing 5 times move to DLQ
- DLQ events can be manually reviewed and reprocessed
- DLQ dashboard shows stuck events with error details

**Logging and Monitoring**:
- All errors logged with context (event ID, timestamp, stack trace)
- Error metrics tracked: error rate by type, retry counts, DLQ size
- Alerts triggered on: high error rate, DLQ growth, circuit breaker opens

## Testing Strategy

### Unit Testing

Unit tests will verify specific examples and edge cases for individual components:

**Pipeline Monitor**:
- Valid webhook payload parsing
- Invalid webhook payload rejection
- Queue operations (add, retrieve, empty queue)

**Log Parser**:
- Parsing various log formats (npm, pytest, eslint, etc.)
- Handling empty logs
- Handling logs with no errors
- Extracting multiple errors from single log

**Fix Generator**:
- Prompt construction with various failure types
- Confidence score calculation with different historical data
- Similar fix retrieval with various patterns

**PR Automator**:
- PR title and body generation
- Label generation for different failure types
- Branch name generation

**Dashboard**:
- Statistics calculation with various datasets
- Leaderboard sorting
- Time-based filtering edge cases (exactly 30 days, future dates)

### Property-Based Testing

Property-based testing will verify universal properties across all inputs using **fast-check** library (JavaScript/TypeScript property testing). Each test will run a minimum of 100 iterations.

**Configuration**:
```typescript
import fc from 'fast-check';

// Configure all property tests to run 100+ iterations
const testConfig = { numRuns: 100 };
```

**Test Tagging**:
Each property-based test will include a comment explicitly referencing the design document property:
```typescript
// Feature: necro-pipeline, Property 3: Event persistence round-trip
test('persisting and retrieving events preserves data', () => {
  fc.assert(fc.property(
    failureEventArbitrary(),
    async (event) => {
      const saved = await storage.save(event);
      const retrieved = await storage.get(saved.id);
      expect(retrieved).toEqual(event);
    }
  ), testConfig);
});
```

**Property Test Coverage**:
- All 49 correctness properties will be implemented as property-based tests
- Each property maps to exactly one test
- Tests will use generators for: webhook payloads, log strings, failure events, fix patches, timestamps, configuration objects

**Generators**:
Custom generators will be created for domain objects:
- `failureEventArbitrary()`: Generates random failure events
- `webhookPayloadArbitrary()`: Generates valid GitHub webhook payloads
- `logStringArbitrary()`: Generates logs with embedded errors
- `parsedFailureArbitrary()`: Generates parsed failure data
- `fixPatchArbitrary()`: Generates file patches

### Integration Testing

Integration tests will verify end-to-end flows with real external services (using test repositories):

- Webhook receipt → log parsing → fix generation → PR creation
- Polling mode operation
- Learning system with multiple resurrections
- Dashboard real-time updates

### Manual Testing

Manual testing will verify:
- Spooky UI theme and animations
- Audio playback and muting
- User experience flows
- Visual feedback and notifications

## Performance Considerations

### Scalability Targets

- Handle 100 concurrent failure events
- Process single failure in under 30 seconds (excluding AI generation)
- Support 1000+ repositories
- Dashboard loads in under 2 seconds

### Optimization Strategies

**Caching**:
- Cache GitHub API responses (workflow runs, file contents) for 5 minutes
- Cache similar fix patterns in memory
- Cache repository metadata

**Async Processing**:
- Use job queue for failure processing (Bull or similar)
- Parallel log parsing for multiple jobs
- Non-blocking AI generation

**Database Indexing**:
- Index on: repository, failure_time, status, failure_type
- Composite index on (repository, failure_time) for leaderboard queries

**Rate Limiting**:
- Respect GitHub API rate limits (5000 requests/hour)
- Queue requests when approaching limits
- Use conditional requests (ETags) to save quota

## Security Considerations

### Authentication and Authorization

- GitHub tokens stored encrypted at rest
- Tokens never logged or exposed in UI
- Webhook secrets validated using HMAC
- API endpoints require authentication

### Input Validation

- Webhook payloads validated against GitHub schema
- Configuration inputs sanitized
- File paths validated to prevent directory traversal
- Generated code validated before committing

### Secrets Management

- Use environment variables for sensitive config
- Support external secret managers (AWS Secrets Manager, etc.)
- Rotate webhook secrets periodically
- Audit log for secret access

### Code Injection Prevention

- AI-generated code sandboxed during validation
- No eval() or dynamic code execution
- File patches validated for malicious content
- PR descriptions sanitized to prevent XSS

## Deployment

### Infrastructure

- **Application**: Node.js server (Express)
- **Database**: SQLite file (or PostgreSQL for production)
- **Hosting**: Docker container, deployable to any cloud provider
- **Webhook Endpoint**: Public HTTPS endpoint with valid SSL certificate

### Configuration

Environment variables:
```bash
GITHUB_TOKEN=ghp_xxx                    # GitHub personal access token
WEBHOOK_SECRET=xxx                       # Secret for webhook validation
POLLING_ENABLED=false                    # Enable polling mode
POLLING_INTERVAL=60                      # Polling interval in seconds
DATABASE_PATH=./data/necropipeline.db   # SQLite database path
PORT=3000                                # Server port
LOG_LEVEL=info                           # Logging level
AI_PROVIDER=kiro                         # AI provider for fix generation
```

### Monitoring

- Health check endpoint: `/health`
- Metrics endpoint: `/metrics` (Prometheus format)
- Key metrics: failure rate, resurrection rate, processing time, error rate
- Logs: Structured JSON logs with correlation IDs

## Future Enhancements

1. **Multi-Platform Support**: Extend beyond GitHub Actions to Jenkins, GitLab CI, CircleCI
2. **Custom Fix Templates**: Allow users to define fix templates for project-specific patterns
3. **Slack/Discord Integration**: Send notifications to team channels
4. **A/B Testing**: Generate multiple fixes and test them in parallel
5. **Predictive Failures**: Use ML to predict failures before they occur
6. **Team Collaboration**: Allow developers to review and approve fixes before PR creation
7. **Cost Tracking**: Track CI/CD costs saved by automated fixes
8. **Mobile App**: iOS/Android app for monitoring on the go
