# Learning System

The learning system enables NecroPipeline to improve fix accuracy over time by recording outcomes and using historical data to inform future fix generation.

## Features

### 1. Fix Outcome Recording
- Records whether a fix attempt succeeded or failed
- Stores outcomes in the database for historical analysis
- Requirements: 9.1

### 2. Similarity Matching
- Uses Levenshtein distance algorithm to find similar failure patterns
- Combines multiple factors for matching:
  - Failure type matching (40% weight)
  - Error message similarity (40% weight)
  - Key term overlap (20% weight)
- Filters results to only include patterns with >30% similarity
- Requirements: 9.2

### 3. Historical Fix Retrieval
- Queries database for similar past failures
- Returns fixes sorted by similarity and success rate
- Supports both simple pattern matching and complex failure analysis
- Requirements: 9.2

### 4. Confidence Score Calculation
- Calculates confidence based on historical success rates
- Formula: `success_count / total_attempts`
- Handles edge cases:
  - No history: returns 0.5 (neutral confidence)
  - Division by zero: returns 0.5
  - All failures: returns 0.0
- Can calculate for specific failures using weighted average of similar fixes
- Requirements: 9.4

### 5. Fix Status Management
- Updates failure event status when resurrection succeeds or fails
- Integrates with the event tracking system
- Provides convenience functions for marking fixes
- Requirements: 9.3

## API

### Core Functions

```typescript
// Record a fix outcome
recordFixOutcome(fixId: string, success: boolean): void

// Get similar fixes for a failure pattern
getSimilarFixPatterns(failurePattern: string, limit?: number): HistoricalFix[]

// Get similar fixes for a parsed failure (enhanced matching)
getSimilarFixesForFailure(failure: ParsedFailure, limit?: number): HistoricalFix[]

// Calculate confidence score for a failure type
calculateConfidenceScore(failureType: string): number

// Calculate confidence score for a specific failure
calculateConfidenceScoreForFailure(failure: ParsedFailure): number
```

### Workflow Functions

```typescript
// Record a complete fix attempt (outcome + pattern)
recordFixAttempt(fix: GeneratedFix, failure: ParsedFailure, success: boolean): void

// Mark fix as failed and update event status
markFixAsFailed(fixId: string, eventId: string): void

// Mark fix as successful and update event status
markFixAsSuccessful(fixId: string, eventId: string): void

// Get learning system statistics
getLearningStatistics(): {
  totalPatterns: number;
  totalAttempts: number;
  overallSuccessRate: number;
  patternsByType: Record<string, { count: number; successRate: number }>;
}
```

## Usage Example

```typescript
import {
  getSimilarFixesForFailure,
  calculateConfidenceScoreForFailure,
  recordFixAttempt,
  markFixAsSuccessful
} from './storage/index.js';

// When generating a fix
const failure: ParsedFailure = {
  eventId: 'event-123',
  failureType: 'test_failure',
  errorMessage: 'assertion failed: expected 5, got 3',
  affectedFiles: [],
  context: 'test context'
};

// Get similar historical fixes
const similarFixes = getSimilarFixesForFailure(failure, 10);

// Calculate confidence score
const confidence = calculateConfidenceScoreForFailure(failure);

// Generate fix using historical data...
const fix = await generateFix(failure);

// After PR is merged and CI passes
recordFixAttempt(fix, failure, true);
markFixAsSuccessful(fix.id, failure.eventId);
```

## Similarity Algorithm

The system uses a multi-factor similarity algorithm:

1. **Levenshtein Distance**: Measures edit distance between strings
2. **Type Matching**: Exact match on failure type (test_failure, syntax_error, etc.)
3. **Key Term Extraction**: Removes noise words and extracts meaningful terms
4. **Weighted Scoring**: Combines factors with configurable weights

### Example

For a failure:
```
Type: test_failure
Message: "assertion failed: expected 5, got 3"
```

The system will:
1. Extract key terms: ["assertion", "failed", "expected", "got"]
2. Match against historical patterns with same type
3. Calculate similarity scores for error messages
4. Return top matches sorted by similarity and success rate

## Database Schema

```sql
-- Fix outcomes
CREATE TABLE fix_outcomes (
  id TEXT PRIMARY KEY,
  fix_id TEXT NOT NULL,
  success BOOLEAN NOT NULL,
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Fix patterns for learning
CREATE TABLE fix_patterns (
  id TEXT PRIMARY KEY,
  failure_pattern TEXT NOT NULL,
  fix_pattern TEXT NOT NULL,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  last_used DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Future Enhancements

- Machine learning models for pattern recognition
- Clustering of similar failures
- Automatic pattern refinement
- Confidence score calibration
- A/B testing of different fix strategies
