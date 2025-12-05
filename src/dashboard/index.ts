/**
 * Dashboard API Implementation
 * Provides REST endpoints for the Resurrection Dashboard
 * Requirements: 5.1, 5.2, 5.3, 9.5, 11.1, 11.2, 11.3, 11.4, 11.5, 12.3
 */

import type { Request, Response, Router, NextFunction } from 'express';
import express from 'express';
import {
  getFailureEventsByDateRange,
  getAllFailureEvents,
  getFailureEvent
} from '../storage/failure-events.js';
import {
  getParsedFailureByEventId
} from '../storage/parsed-failures.js';
import {
  getGeneratedFixByFailureId
} from '../storage/fixes.js';
import {
  getPullRequestByFixId
} from '../storage/pull-requests.js';
import {
  getDatabase
} from '../storage/database.js';
import type {
  FailureWithStatus,
  Statistics,
  LeaderboardEntry,
  FailureType
} from '../types/index.js';

/**
 * Assign themed badges based on resurrection milestones
 * Requirements: 11.4
 */
function assignBadge(resurrections: number): string {
  if (resurrections >= 100) {
    return 'Master Necromancer';
  } else if (resurrections >= 50) {
    return 'Dark Sorcerer';
  } else if (resurrections >= 25) {
    return 'Graveyard Keeper';
  } else if (resurrections >= 10) {
    return 'Apprentice Necromancer';
  } else if (resurrections >= 5) {
    return 'Spirit Whisperer';
  } else if (resurrections >= 1) {
    return 'Novice Resurrector';
  }
  return 'Wandering Soul';
}

/**
 * Get complete failure information with all associated data
 * Requirements: 5.2, 5.3, 9.5, 12.3
 */
async function getFailureWithStatus(eventId: string): Promise<FailureWithStatus | null> {
  const event = getFailureEvent(eventId);
  if (!event) {
    return null;
  }

  const result: FailureWithStatus = { ...event };

  // Get parsed failure (includes AI explanation and technical logs)
  const parsedFailure = getParsedFailureByEventId(eventId);
  if (parsedFailure) {
    result.parsedFailure = {
      eventId: parsedFailure.eventId,
      failureType: parsedFailure.failureType,
      errorMessage: parsedFailure.errorMessage,
      stackTrace: parsedFailure.stackTrace,
      affectedFiles: parsedFailure.affectedFiles,
      context: parsedFailure.context
    };

    // Get generated fix (includes confidence score and explanation)
    const fix = getGeneratedFixByFailureId(parsedFailure.id);
    if (fix) {
      result.generatedFix = fix;

      // Get pull request
      const pr = getPullRequestByFixId(fix.id);
      if (pr) {
        result.pullRequest = {
          url: pr.url,
          number: pr.number,
          branchName: pr.branchName,
          title: pr.title,
          body: pr.body
        };

        // If PR exists and status is resurrected, set resurrection time
        if (event.status === 'resurrected' || event.status === 'pr_created') {
          // Get PR creation time from database
          const db = getDatabase();
          const prStmt = db.prepare(`
            SELECT created_at FROM pull_requests WHERE id = ?
          `);
          const prRow = prStmt.get(pr.id) as any;
          if (prRow) {
            result.resurrectionTime = new Date(prRow.created_at);
          }
        }
      }
    }
  }

  return result;
}

/**
 * Create Express router with all dashboard API endpoints
 */
export function createDashboardRouter(): Router {
  const router = express.Router();

  /**
   * GET /api/failures
   * Get paginated list of failures with date filtering
   * Requirements: 5.1, 5.2, 5.3, 9.5, 12.3
   */
  router.get('/failures', async (_req: Request, res: Response) => {
    try {
      const limit = parseInt(_req.query.limit as string) || 50;
      const offset = parseInt(_req.query.offset as string) || 0;
      const days = parseInt(_req.query.days as string) || 30;

      // Calculate date range (past N days, default 30)
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Get failures in date range
      const events = getFailureEventsByDateRange(startDate, endDate);

      // Apply pagination
      const paginatedEvents = events.slice(offset, offset + limit);

      // Enrich with full data
      const failures: FailureWithStatus[] = [];
      for (const event of paginatedEvents) {
        const fullFailure = await getFailureWithStatus(event.id);
        if (fullFailure) {
          failures.push(fullFailure);
        }
      }

      res.json({
        failures,
        total: events.length,
        limit,
        offset
      });
    } catch (error) {
      console.error('Error fetching failures:', error);
      res.status(500).json({ error: 'Failed to fetch failures' });
    }
  });

  /**
   * GET /api/statistics
   * Get system-wide statistics
   * Requirements: 11.1, 11.3
   */
  router.get('/statistics', (_req: Request, res: Response) => {
    try {
      const db = getDatabase();

      // Get total failures
      const totalStmt = db.prepare(`
        SELECT COUNT(*) as count FROM failure_events
      `);
      const totalRow = totalStmt.get() as any;
      const totalFailures = totalRow.count;

      // Get total resurrections (resurrected status)
      const resurrectionsStmt = db.prepare(`
        SELECT COUNT(*) as count FROM failure_events WHERE status = 'resurrected'
      `);
      const resurrectionsRow = resurrectionsStmt.get() as any;
      const totalResurrections = resurrectionsRow.count;

      // Calculate success rate
      const successRate = totalFailures > 0 ? totalResurrections / totalFailures : 0;

      // Calculate average time to fix (from when WE detected it, not when GitHub failed)
      const avgTimeStmt = db.prepare(`
        SELECT 
          AVG(
            (julianday(pr.created_at) - julianday(fe.created_at)) * 24 * 60 * 60 * 1000
          ) as avg_time_ms
        FROM failure_events fe
        JOIN parsed_failures pf ON pf.event_id = fe.id
        JOIN generated_fixes gf ON gf.failure_id = pf.id
        JOIN pull_requests pr ON pr.fix_id = gf.id
        WHERE fe.status = 'resurrected' OR fe.status = 'pr_created'
      `);
      const avgTimeRow = avgTimeStmt.get() as any;
      const averageTimeToFix = avgTimeRow.avg_time_ms || 0;

      // Get failure type breakdown
      const breakdownStmt = db.prepare(`
        SELECT 
          pf.failure_type,
          COUNT(*) as count
        FROM parsed_failures pf
        GROUP BY pf.failure_type
      `);
      const breakdownRows = breakdownStmt.all() as any[];

      const failureTypeBreakdown: Record<FailureType, number> = {
        test_failure: 0,
        dependency_error: 0,
        syntax_error: 0,
        lint_error: 0,
        timeout: 0,
        env_variable_missing: 0,
        unknown: 0
      };

      for (const row of breakdownRows) {
        failureTypeBreakdown[row.failure_type as FailureType] = row.count;
      }

      const statistics: Statistics = {
        totalFailures,
        totalResurrections,
        successRate,
        averageTimeToFix,
        failureTypeBreakdown
      };

      res.json(statistics);
    } catch (error) {
      console.error('Error calculating statistics:', error);
      res.status(500).json({ error: 'Failed to calculate statistics' });
    }
  });

  /**
   * GET /api/leaderboard
   * Get repository leaderboard sorted by resurrection count
   * Requirements: 11.2, 11.4
   */
  router.get('/leaderboard', (_req: Request, res: Response) => {
    try {
      const db = getDatabase();

      // Get resurrection counts by repository
      const leaderboardStmt = db.prepare(`
        SELECT 
          fe.repository,
          COUNT(*) as total_failures,
          SUM(CASE WHEN fe.status = 'resurrected' THEN 1 ELSE 0 END) as resurrections
        FROM failure_events fe
        GROUP BY fe.repository
        HAVING resurrections > 0
        ORDER BY resurrections DESC, total_failures DESC
      `);

      const rows = leaderboardStmt.all() as any[];

      const leaderboard: LeaderboardEntry[] = rows.map(row => {
        const resurrections = row.resurrections;
        const totalFailures = row.total_failures;
        const successRate = totalFailures > 0 ? resurrections / totalFailures : 0;
        const badge = assignBadge(resurrections);

        return {
          repository: row.repository,
          resurrections,
          successRate,
          badge
        };
      });

      res.json(leaderboard);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
  });

  /**
   * GET /api/statistics/export
   * Export statistics in JSON format
   * Requirements: 11.5
   */
  router.get('/statistics/export', async (_req: Request, res: Response) => {
    try {
      const db = getDatabase();

      // Get all failures with full details
      const allEvents = getAllFailureEvents();
      const failures: FailureWithStatus[] = [];

      for (const event of allEvents) {
        const fullFailure = await getFailureWithStatus(event.id);
        if (fullFailure) {
          failures.push(fullFailure);
        }
      }

      // Get statistics
      const totalStmt = db.prepare(`
        SELECT COUNT(*) as count FROM failure_events
      `);
      const totalRow = totalStmt.get() as any;
      const totalFailures = totalRow.count;

      const resurrectionsStmt = db.prepare(`
        SELECT COUNT(*) as count FROM failure_events WHERE status = 'resurrected'
      `);
      const resurrectionsRow = resurrectionsStmt.get() as any;
      const totalResurrections = resurrectionsRow.count;

      const successRate = totalFailures > 0 ? totalResurrections / totalFailures : 0;

      // Get failure type breakdown
      const breakdownStmt = db.prepare(`
        SELECT 
          pf.failure_type,
          COUNT(*) as count
        FROM parsed_failures pf
        GROUP BY pf.failure_type
      `);
      const breakdownRows = breakdownStmt.all() as any[];

      const failureTypeBreakdown: Record<string, number> = {};
      for (const row of breakdownRows) {
        failureTypeBreakdown[row.failure_type] = row.count;
      }

      // Get leaderboard
      const leaderboardStmt = db.prepare(`
        SELECT 
          fe.repository,
          COUNT(*) as total_failures,
          SUM(CASE WHEN fe.status = 'resurrected' THEN 1 ELSE 0 END) as resurrections
        FROM failure_events fe
        GROUP BY fe.repository
        ORDER BY resurrections DESC
      `);

      const leaderboardRows = leaderboardStmt.all() as any[];
      const leaderboard = leaderboardRows.map(row => ({
        repository: row.repository,
        resurrections: row.resurrections,
        totalFailures: row.total_failures,
        successRate: row.total_failures > 0 ? row.resurrections / row.total_failures : 0,
        badge: assignBadge(row.resurrections)
      }));

      const exportData = {
        exportDate: new Date().toISOString(),
        summary: {
          totalFailures,
          totalResurrections,
          successRate,
          failureTypeBreakdown
        },
        leaderboard,
        failures: failures.map(f => ({
          id: f.id,
          repository: f.repository,
          workflowName: f.workflowName,
          failureTime: f.failureTime.toISOString(),
          status: f.status,
          failureType: f.parsedFailure?.failureType,
          errorMessage: f.parsedFailure?.errorMessage,
          confidenceScore: f.generatedFix?.confidenceScore,
          prUrl: f.pullRequest?.url,
          resurrectionTime: f.resurrectionTime?.toISOString()
        }))
      };

      // Set headers for file download
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="necropipeline-export-${Date.now()}.json"`);
      res.json(exportData);
    } catch (error) {
      console.error('Error exporting statistics:', error);
      res.status(500).json({ error: 'Failed to export statistics' });
    }
  });

  /**
   * GET /api/failures/:id
   * Get detailed information for a specific failure
   * Requirements: 5.2, 9.5, 12.3
   */
  router.get('/failures/:id', async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const failure = await getFailureWithStatus(id);

      if (!failure) {
        res.status(404).json({ error: 'Failure not found' });
        return;
      }

      res.json(failure);
    } catch (error) {
      console.error('Error fetching failure details:', error);
      res.status(500).json({ error: 'Failed to fetch failure details' });
    }
  });

  return router;
}

/**
 * Create and configure Express app with dashboard routes
 */
export function createDashboardApp(): express.Application {
  const app = express();

  // Middleware
  app.use(express.json());

  // CORS for development
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
  });

  // Mount dashboard API routes
  app.use('/api', createDashboardRouter());

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  return app;
}

// Export real-time update functionality
export {
  RealtimeUpdateManager,
  statusUpdateEmitter,
  emitFailureDetected,
  emitParsingComplete,
  emitFixGenerated,
  emitPRCreated,
  emitResurrected
} from './realtime.js';
