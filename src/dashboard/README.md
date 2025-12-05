# Resurrection Dashboard

Spooky-themed REST API for the NecroPipeline dashboard with statistics and leaderboards.

## Responsibilities
- Display failure and resurrection history
- Show real-time status updates
- Render spooky animations and effects
- Display statistics and leaderboards
- Provide AI explanations

## API Endpoints

### GET /api/failures
Get paginated list of failures with date filtering.

**Query Parameters:**
- `limit` (number, default: 50) - Number of results per page
- `offset` (number, default: 0) - Pagination offset
- `days` (number, default: 30) - Number of days to look back

**Response:**
```json
{
  "failures": [
    {
      "id": "uuid",
      "repository": "owner/repo",
      "workflowName": "CI",
      "failureTime": "2024-01-01T10:00:00Z",
      "status": "resurrected",
      "parsedFailure": {
        "failureType": "test_failure",
        "errorMessage": "Test failed",
        "stackTrace": "...",
        "context": "..."
      },
      "generatedFix": {
        "explanation": "The spirits reveal...",
        "confidenceScore": 0.85
      },
      "pullRequest": {
        "url": "https://github.com/owner/repo/pull/123",
        "number": 123
      },
      "resurrectionTime": "2024-01-01T10:05:00Z"
    }
  ],
  "total": 100,
  "limit": 50,
  "offset": 0
}
```

**Requirements:** 5.1, 5.2, 5.3, 9.5, 12.3

### GET /api/failures/:id
Get detailed information for a specific failure.

**Response:** Single failure object with all associated data.

**Requirements:** 5.2, 9.5, 12.3

### GET /api/statistics
Get system-wide statistics.

**Response:**
```json
{
  "totalFailures": 150,
  "totalResurrections": 120,
  "successRate": 0.8,
  "averageTimeToFix": 300000,
  "failureTypeBreakdown": {
    "test_failure": 50,
    "dependency_error": 30,
    "syntax_error": 20,
    "lint_error": 15,
    "timeout": 10,
    "env_variable_missing": 5,
    "unknown": 20
  }
}
```

**Requirements:** 11.1, 11.3

### GET /api/leaderboard
Get repository leaderboard sorted by resurrection count.

**Response:**
```json
[
  {
    "repository": "owner/repo1",
    "resurrections": 50,
    "successRate": 0.85,
    "badge": "Master Necromancer"
  },
  {
    "repository": "owner/repo2",
    "resurrections": 25,
    "successRate": 0.75,
    "badge": "Graveyard Keeper"
  }
]
```

**Badges:**
- 100+ resurrections: "Master Necromancer"
- 50+ resurrections: "Dark Sorcerer"
- 25+ resurrections: "Graveyard Keeper"
- 10+ resurrections: "Apprentice Necromancer"
- 5+ resurrections: "Spirit Whisperer"
- 1+ resurrections: "Novice Resurrector"
- 0 resurrections: "Wandering Soul"

**Requirements:** 11.2, 11.4

### GET /api/statistics/export
Export statistics in JSON format for download.

**Response:** Complete export with all failures, statistics, and leaderboard data.

**Requirements:** 11.5

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T10:00:00Z"
}
```

## WebSocket Real-time Updates

The dashboard supports real-time updates via WebSockets for live monitoring.

### WebSocket Endpoint
`ws://localhost:3000/ws`

### Connection
```javascript
const ws = new WebSocket('ws://localhost:3000/ws');

ws.onopen = () => {
  console.log('Connected to NecroPipeline real-time updates');
};

ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log('Status update:', update);
};
```

### Status Update Types
The WebSocket server broadcasts the following update types:

1. **failure_detected** - New pipeline failure detected
2. **parsing_complete** - Log parsing finished
3. **fix_generated** - AI fix generation complete
4. **pr_created** - Pull request submitted
5. **resurrected** - Resurrection success or failure

### Update Format
```json
{
  "type": "failure_detected",
  "eventId": "uuid",
  "data": {
    "repository": "owner/repo",
    "workflowName": "CI Pipeline",
    "failureTime": "2024-01-01T10:00:00Z"
  }
}
```

### Emitting Updates
Use helper functions to emit status updates during pipeline processing:

```typescript
import {
  emitFailureDetected,
  emitParsingComplete,
  emitFixGenerated,
  emitPRCreated,
  emitResurrected
} from './dashboard/index.js';

// Emit failure detected
emitFailureDetected(eventId, {
  repository: 'owner/repo',
  workflowName: 'CI Pipeline'
});

// Emit parsing complete
emitParsingComplete(eventId, {
  failureType: 'test_failure',
  errorMessage: 'Test failed'
});

// Emit fix generated
emitFixGenerated(eventId, {
  fixId: 'fix-123',
  confidenceScore: 0.85
});

// Emit PR created
emitPRCreated(eventId, {
  prUrl: 'https://github.com/owner/repo/pull/1',
  prNumber: 1
});

// Emit resurrection complete
emitResurrected(eventId, {
  success: true,
  resurrectionTime: new Date()
});
```

**Requirements:** 5.5

## Usage

```typescript
import { createServer } from 'http';
import { createDashboardApp, RealtimeUpdateManager } from './dashboard/index.js';
import { initializeDatabase } from './storage/index.js';

// Initialize database
initializeDatabase('./data/necropipeline.db');

// Create Express app
const app = createDashboardApp();

// Create HTTP server
const httpServer = createServer(app);

// Initialize WebSocket manager
const realtimeManager = new RealtimeUpdateManager();
realtimeManager.initialize(httpServer);

// Start server
httpServer.listen(3000, () => {
  console.log('Dashboard running on http://localhost:3000');
  console.log('WebSocket endpoint: ws://localhost:3000/ws');
});
```

See `example.ts` and `realtime-example.ts` for complete examples.

## Features

### Pagination
All list endpoints support pagination via `limit` and `offset` query parameters.

### Date Filtering
The `/api/failures` endpoint filters by date range (default: past 30 days).

### Confidence Scores
All resurrection responses include confidence scores based on historical success rates.

### AI Explanations
Failure details include both AI-generated explanations and technical logs (stack traces, context).

### Themed Badges
Repositories earn spooky-themed badges based on resurrection milestones.

## Testing

Run tests with:
```bash
npm test -- src/dashboard/dashboard.test.ts
```

Tests cover:
- Pagination and date filtering
- Statistics calculation
- Leaderboard sorting and badge assignment
- Export format validation
- Confidence score display
- AI explanation inclusion
