# Implementation Plan

- [x] 1. Set up project structure and dependencies
  - Initialize Node.js TypeScript project with proper tsconfig
  - Install core dependencies: Express, Octokit, SQLite (better-sqlite3), fast-check, Vitest
  - Create directory structure: src/{monitor, parser, generator, automator, dashboard, storage, types}
  - Set up testing framework with Vitest and fast-check configuration (minimum 100 iterations)
  - Configure ESLint and Prettier for code quality
  - _Requirements: 8.1_

- [x] 2. Define core TypeScript interfaces and types
  - Define all data model interfaces (FailureEvent, ParsedFailure, GeneratedFix, PullRequest, etc.)
  - Define FailureType enum and other type unions
  - Create types/index.ts as central type definitions
  - _Requirements: 1.4, 2.6, 3.6, 4.6, 9.1_

- [x] 3. Implement database schema and storage layer
  - Create SQLite schema with all tables from design document
  - Implement database connection and initialization utilities
  - Write storage operations for failure events (save, retrieve, update, query by date/repo/status)
  - Write storage operations for parsed failures, fixes, patches, and PRs
  - Write storage operations for learning data (fix outcomes, fix patterns)
  - _Requirements: 1.4, 2.6, 3.6, 4.6, 5.1, 9.1, 9.2_

- [ ]* 3.1 Write property test for event persistence
  - **Property 3: Event persistence round-trip**
  - **Validates: Requirements 1.4**

- [ ]* 3.2 Write property test for outcome recording
  - **Property 32: Outcome recording round-trip**
  - **Validates: Requirements 9.1**

- [ ]* 3.3 Write property test for state persistence
  - **Property 31: State persistence across restarts**
  - **Validates: Requirements 8.5**

- [x] 4. Implement Pipeline Monitor component
  - Create Express webhook endpoint to receive GitHub Actions events
  - Implement webhook signature validation using HMAC-SHA256
  - Implement webhook payload parsing to extract workflow name, repository, commit SHA, and timestamp
  - Handle workflow_run and check_run event types
  - Create failure event queue with add, retrieve, and remove operations
  - Persist queue to database for durability
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 6.2_

- [ ]* 4.1 Write property test for webhook extraction
  - **Property 1: Webhook payload extraction completeness**
  - **Validates: Requirements 1.2**

- [ ]* 4.2 Write property test for queue integrity
  - **Property 2: Queue integrity under concurrent failures**
  - **Validates: Requirements 1.3**

- [x] 4.3 Implement polling mode (optional fallback)
  - Create GitHub API polling function using Octokit to check workflow runs
  - Implement polling interval configuration (30-300 seconds)
  - Add polling scheduler with setInterval
  - _Requirements: 1.1, 6.5_

- [ ]* 4.4 Write property test for polling interval validation
  - **Property 24: Polling interval validation**
  - **Validates: Requirements 6.5**

- [x] 5. Implement Log Parser component
  - Create GitHub API client wrapper using Octokit for fetching workflow logs
  - Implement log fetching with authentication using GitHub token
  - Write regex patterns for common error markers (ERROR, FAIL, Exception, etc.)
  - Extract error messages, stack traces, and surrounding context
  - Handle multi-line stack traces
  - _Requirements: 2.1, 2.2_

- [ ]* 5.1 Write property test for log error extraction
  - **Property 4: Log error extraction completeness**
  - **Validates: Requirements 2.2**

- [x] 5.2 Implement test failure parsing
  - Write patterns for test frameworks (Jest, Pytest, JUnit, Mocha, etc.)
  - Extract test name, assertion type, expected/actual values
  - Identify test file and line number from stack traces
  - _Requirements: 2.3_

- [ ]* 5.3 Write property test for test failure extraction
  - **Property 5: Test failure component extraction**
  - **Validates: Requirements 2.3**

- [x] 5.4 Implement dependency error parsing
  - Write patterns for package managers (npm, pip, maven, cargo, etc.)
  - Extract package name and version requirements
  - Identify missing vs. version conflict errors
  - _Requirements: 2.4_

- [ ]* 5.5 Write property test for dependency parsing
  - **Property 6: Dependency error parsing**
  - **Validates: Requirements 2.4**

- [x] 5.6 Implement syntax error parsing
  - Write patterns for syntax errors in various languages (JS, Python, Java, etc.)
  - Extract file path, line number, and error description
  - Handle both relative and absolute paths
  - _Requirements: 2.5_

- [ ]* 5.7 Write property test for syntax error extraction
  - **Property 7: Syntax error location extraction**
  - **Validates: Requirements 2.5**

- [x] 5.8 Implement failure type categorization
  - Create categorization logic based on error patterns
  - Map error patterns to FailureType enum (test_failure, dependency_error, syntax_error, lint_error, timeout, env_variable_missing, unknown)
  - Handle unknown failure types gracefully
  - _Requirements: 2.6_

- [ ]* 5.9 Write property test for categorization
  - **Property 8: Failure type categorization completeness**
  - **Validates: Requirements 2.6**

- [x] 6. Implement Fix Generator component
  - Build AI prompt templates for each failure type (test, dependency, syntax, lint, timeout, env)
  - Include error context, relevant code, and failure type in prompts
  - Implement file content fetching from GitHub API
  - Integrate with Kiro AI agent for fix generation (or placeholder for AI service)
  - Add timeout handling for AI requests (30 second timeout)
  - Generate human-readable explanations for all failures
  - _Requirements: 3.1, 3.6, 12.1_

- [ ]* 6.1 Write property test for prompt construction
  - **Property 9: AI prompt construction completeness**
  - **Validates: Requirements 3.1**

- [x] 6.2 Implement fix patch generation for dependency errors
  - Generate package.json, requirements.txt, pom.xml, or Cargo.toml updates
  - Validate generated JSON/YAML/TOML syntax
  - _Requirements: 3.3, 7.2_

- [ ]* 6.3 Write property test for dependency fix format
  - **Property 10: Dependency fix format validity**
  - **Property 25: Dependency configuration format validity**
  - **Validates: Requirements 3.3, 7.2**

- [x] 6.4 Implement fix patch generation for syntax errors
  - Generate code fixes for syntax issues
  - Validate syntax of generated code using language-specific parsers
  - _Requirements: 3.4_

- [ ]* 6.5 Write property test for syntax fix validity
  - **Property 11: Syntax fix validity**
  - **Validates: Requirements 3.4**

- [x] 6.6 Implement fix patch validation
  - Create syntax validators for common languages (JS/TS, Python, Java, etc.)
  - Validate patches before returning them
  - _Requirements: 3.5_

- [ ]* 6.7 Write property test for patch validation
  - **Property 12: Fix patch syntax validation**
  - **Validates: Requirements 3.5**

- [x] 6.8 Implement fix generation for environment variables
  - Generate GitHub Actions workflow YAML updates
  - Add environment variable definitions to workflow files
  - Validate YAML syntax using yaml parser
  - _Requirements: 7.4_

- [ ]* 6.9 Write property test for env var configuration
  - **Property 27: Environment variable configuration validity**
  - **Validates: Requirements 7.4**

- [x] 6.10 Implement fix generation for timeouts
  - Generate workflow YAML updates with increased timeouts
  - Ensure timeout values are greater than original (e.g., 2x original)
  - _Requirements: 7.5_

- [ ]* 6.11 Write property test for timeout configuration
  - **Property 28: Timeout configuration validity**
  - **Validates: Requirements 7.5**

- [x] 6.12 Implement fix generation for linting errors
  - Generate code fixes conforming to linting rules
  - Validate fixes would pass linting (if linter available)
  - _Requirements: 7.3_

- [ ]* 6.13 Write property test for linting fix validity
  - **Property 26: Linting fix validity**
  - **Validates: Requirements 7.3**

- [x] 7. Implement learning system
  - Create function to record fix outcomes (success/failure) in database
  - Implement similarity matching algorithm for failure patterns (string similarity or pattern matching)
  - Query historical fixes based on failure type and error message similarity
  - Build confidence score calculation (success_count / total_attempts)
  - Handle edge cases (no history, all failures, division by zero)
  - Update fix status when resurrection fails
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ]* 7.1 Write property test for historical fix retrieval
  - **Property 33: Historical fix retrieval**
  - **Validates: Requirements 9.2**

- [ ]* 7.2 Write property test for failed fix marking
  - **Property 34: Failed fix marking**
  - **Validates: Requirements 9.3**

- [ ]* 7.3 Write property test for confidence calculation
  - **Property 35: Confidence score calculation**
  - **Validates: Requirements 9.4**

- [x] 8. Implement PR Automator component
  - Create GitHub API client using Octokit for repository operations
  - Implement branch creation from commit SHA (branch name: necro-fix-{timestamp})
  - Implement file update and commit functionality
  - Write function to apply file patches to repository files
  - Handle multiple files in single patch
  - Generate PR title with failure type and affected component
  - Generate PR body with error, root cause, fix, and spooky-themed language
  - Add links to workflow run and logs in PR body
  - Add labels: "automated-fix" and category-specific labels
  - Update failure event with PR URL after creation
  - Store PR metadata in database
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [ ]* 8.1 Write property test for patch application
  - **Property 13: Patch application correctness**
  - **Validates: Requirements 4.2**

- [ ]* 8.2 Write property test for PR title
  - **Property 14: PR title informativeness**
  - **Validates: Requirements 4.3**

- [ ]* 8.3 Write property test for PR body
  - **Property 15: PR body completeness**
  - **Validates: Requirements 4.4**

- [ ]* 8.4 Write property test for PR labels
  - **Property 16: PR label correctness**
  - **Validates: Requirements 4.5**

- [ ]* 8.5 Write property test for PR URL persistence
  - **Property 17: PR URL persistence**
  - **Validates: Requirements 4.6**

- [x] 9. Implement AI explanation generation
  - Build prompts for generating plain-English explanations with root cause analysis
  - Add spooky-themed language to explanation templates ("The spirits reveal...", "The ancient logs speak of...")
  - Ensure at least one themed phrase per explanation
  - Generate troubleshooting suggestions when fix generation fails
  - Include documentation links in fallback suggestions
  - Detect repeated failures with identical error messages
  - Suggest preventive measures for repeated patterns
  - _Requirements: 12.1, 12.2, 12.4, 12.5_

- [ ]* 9.1 Write property test for explanation generation
  - **Property 45: Explanation generation**
  - **Validates: Requirements 12.1**

- [ ]* 9.2 Write property test for themed language
  - **Property 49: Themed explanation language**
  - **Validates: Requirements 12.5**

- [ ]* 9.3 Write property test for fallback suggestions
  - **Property 46: Fallback suggestions provision**
  - **Validates: Requirements 12.2**

- [ ]* 9.4 Write property test for pattern identification
  - **Property 48: Pattern identification**
  - **Validates: Requirements 12.4**

- [x] 10. Implement error handling and resilience
  - Wrap event processing in try-catch blocks for error isolation
  - Continue processing subsequent events on failure
  - Log errors with full context (event ID, timestamp, stack trace)
  - Create retry utility with exponential backoff (initial delay 1s, multiply by 2, max 5 retries)
  - Add jitter (random 0-500ms) to prevent thundering herd
  - Implement circuit breaker for external services (open after 5 failures, half-open after 60s)
  - Create dead letter queue for events that fail 5 times
  - _Requirements: 8.3, 8.4_

- [ ]* 10.1 Write property test for error isolation
  - **Property 29: Error isolation**
  - **Validates: Requirements 8.3**

- [ ]* 10.2 Write property test for exponential backoff
  - **Property 30: Exponential backoff pattern**
  - **Validates: Requirements 8.4**

- [x] 11. Implement configuration and validation
  - Create configuration loader from environment variables (GITHUB_TOKEN, WEBHOOK_SECRET, POLLING_INTERVAL, etc.)
  - Validate GitHub token format (ghp_ prefix, length)
  - Test GitHub API access with token using Octokit
  - Generate specific error messages for each validation failure
  - Include remediation suggestions in error messages
  - Provide webhook secret for GitHub configuration
  - _Requirements: 6.1, 6.2, 6.4_

- [ ]* 11.1 Write property test for token validation
  - **Property 22: GitHub token validation**
  - **Validates: Requirements 6.1**

- [ ]* 11.2 Write property test for error messaging
  - **Property 23: Configuration error messaging**
  - **Validates: Requirements 6.4**

- [x] 12. Implement Dashboard API endpoints
  - Create Express routes for dashboard data
  - Implement GET /api/failures endpoint with pagination and date filtering (past 30 days)
  - Include all required fields: workflow name, repository, failure time, failure type, status, PR link, resurrection timestamp
  - Implement GET /api/statistics endpoint with total failures, resurrections, success rate, average time, failure type breakdown
  - Implement GET /api/leaderboard endpoint sorted by resurrection count
  - Assign themed badges based on milestones ("Master Necromancer", "Graveyard Keeper", etc.)
  - Implement GET /api/statistics/export endpoint for JSON export
  - Include confidence scores in resurrection responses
  - Include AI explanations and technical logs in failure details
  - _Requirements: 5.1, 5.2, 5.3, 9.5, 11.1, 11.2, 11.3, 11.4, 11.5, 12.3_

- [ ]* 12.1 Write property test for time-based filtering
  - **Property 18: Time-based failure filtering**
  - **Validates: Requirements 5.1**

- [ ]* 12.2 Write property test for failure display
  - **Property 19: Failure display completeness**
  - **Validates: Requirements 5.2**

- [ ]* 12.3 Write property test for resurrected display
  - **Property 20: Resurrected pipeline display completeness**
  - **Property 47: Explanation display completeness**
  - **Validates: Requirements 5.3, 12.3**

- [ ]* 12.4 Write property test for statistics
  - **Property 40: Statistics calculation correctness**
  - **Property 42: Failure type aggregation**
  - **Validates: Requirements 11.1, 11.3**

- [ ]* 12.5 Write property test for leaderboard
  - **Property 41: Leaderboard sorting**
  - **Property 43: Badge assignment correctness**
  - **Validates: Requirements 11.2, 11.4**

- [ ]* 12.6 Write property test for export format
  - **Property 44: Statistics export format validity**
  - **Validates: Requirements 11.5**

- [ ]* 12.7 Write property test for confidence display
  - **Property 36: Confidence score display**
  - **Validates: Requirements 9.5**

- [x] 13. Implement real-time updates with WebSockets
  - Add WebSocket support to Express server (using ws library)
  - Implement event subscription mechanism
  - Create event emitter for status updates
  - Emit status updates on: failure detection, parsing complete, fix generation, PR creation, resurrection success/failure
  - Broadcast updates to all connected WebSocket clients
  - _Requirements: 5.5_

- [ ]* 13.1 Write property test for update delivery
  - **Property 21: Real-time update delivery**
  - **Validates: Requirements 5.5**

- [x] 14. Implement spooky notification system
  - Create notification generator for successful resurrections with themed phrases ("Pipeline risen from the dead", "The necromancer's spell succeeded")
  - Create notification generator for failed resurrections with themed phrases ("The dark magic was not strong enough", "The spell failed")
  - Include resurrection details and error context in notifications
  - Emit progress events during fix generation with percentage complete
  - _Requirements: 10.1, 10.3, 10.4_

- [ ]* 14.1 Write property test for success notifications
  - **Property 37: Success notification generation**
  - **Validates: Requirements 10.1**

- [ ]* 14.2 Write property test for failure notifications
  - **Property 39: Themed failure message generation**
  - **Validates: Requirements 10.4**

- [ ]* 14.3 Write property test for progress events
  - **Property 38: Progress event emission**
  - **Validates: Requirements 10.3**

- [x] 15. Implement orchestration and main processing loop
  - Create main event processing pipeline that wires together: monitor → parser → generator → automator
  - Add event status tracking (update status at each stage: pending → parsing → fixing → pr_created → resurrected/failed)
  - Implement system startup: initialize database, load configuration, start webhook listener or polling
  - Create main server entry point (src/index.ts)
  - _Requirements: 8.1, 8.2_

- [x] 16. Build spooky-themed frontend dashboard
  - Create React application with TypeScript (using Vite)
  - Implement Halloween-themed CSS with dark colors (#1a1a1a background), spooky fonts (Creepster, Nosifer), purple/orange accents
  - Create header with spooky title and theme
  - Build failure list view with status indicators
  - Add statistics panel (total failures, resurrections, success rate)
  - Add leaderboard panel with themed badges
  - Add animated tombstone icons for pipeline status
  - Create spell-casting animation for fix generation
  - Implement tombstone cracking animation for resurrection start
  - Add ghost animations for failures
  - Connect to WebSocket for live updates
  - Update UI when new failures or resurrections occur with smooth transitions
  - _Requirements: 5.2, 5.3, 5.4, 5.5, 10.2, 10.3, 10.4, 10.5, 11.1, 11.2_

- [x] 17. Create Kiro integration files
  - Create .kiro/steering/fix-generation-prompts.md with prompt templates for each failure type
  - Include examples of good fixes in steering document
  - Add guidelines for code style
  - Create .kiro/steering/failure-patterns.md documenting common failure patterns and solutions
  - Include regex patterns for log parsing
  - Add categorization rules
  - Create agent hook for webhook events (trigger on webhook receipt)
  - Create agent hook for polling (trigger on schedule)
  - _Requirements: 1.1, 1.5, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 6.5_

- [x] 18. Create documentation and demo
  - Create README.md with setup instructions, configuration options, and architecture overview
  - Document environment variables (GITHUB_TOKEN, WEBHOOK_SECRET, POLLING_INTERVAL, DATABASE_PATH, PORT)
  - Add architecture diagram (can use Mermaid)
  - Write demo script showing failure → fix → PR → success flow
  - Document how to set up GitHub webhook
  - Document how to run the system locally
  - _Requirements: All (Documentation)_

- [x] 19. Final checkpoint - Ensure all tests pass
  - Run all tests (unit and property-based)
  - Verify all property tests run minimum 100 iterations
  - Fix any failing tests
  - Ensure all tests pass, ask the user if questions arise.
