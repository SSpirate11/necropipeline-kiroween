// Database initialization
export {
  initializeDatabase,
  getDatabase,
  closeDatabase
} from './database.js';

// Failure events
export {
  saveFailureEvent,
  getFailureEvent,
  updateFailureEventStatus,
  getFailureEventsByDateRange,
  getFailureEventsByRepository,
  getFailureEventsByStatus,
  getAllFailureEvents,
  deleteFailureEvent
} from './failure-events.js';

// Parsed failures
export {
  saveParsedFailure,
  getParsedFailure,
  getParsedFailureByEventId,
  getParsedFailuresByType,
  getHistoricalFailuresForPattern,
  deleteParsedFailure
} from './parsed-failures.js';

// Generated fixes
export {
  saveGeneratedFix,
  getGeneratedFix,
  getGeneratedFixByFailureId,
  getAllGeneratedFixes,
  deleteGeneratedFix
} from './fixes.js';

// Pull requests
export {
  savePullRequest,
  getPullRequest,
  getPullRequestByFixId,
  getAllPullRequests,
  deletePullRequest
} from './pull-requests.js';

// Learning data
export {
  recordFixOutcome,
  getFixOutcome,
  saveFixPattern,
  getSimilarFixPatterns,
  getSimilarFixesForFailure,
  getAllFixPatterns,
  calculateConfidenceScore,
  calculateConfidenceScoreForFailure,
  deleteFixPattern,
  recordFixAttempt,
  markFixAsFailed,
  markFixAsSuccessful,
  getLearningStatistics
} from './learning.js';
