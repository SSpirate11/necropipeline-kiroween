/**
 * Dashboard API Usage Example
 * Demonstrates how to start the dashboard server and use the API endpoints
 */

import { createDashboardApp } from './index.js';
import { initializeDatabase } from '../storage/index.js';

/**
 * Start the dashboard server
 */
async function startDashboard() {
  // Initialize database
  initializeDatabase('./data/necropipeline.db');

  // Create Express app with dashboard routes
  const app = createDashboardApp();

  // Start server
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🎃 NecroPipeline Dashboard running on http://localhost:${PORT}`);
    console.log(`
Available endpoints:
  - GET  /health                    - Health check
  - GET  /api/failures              - List failures (with pagination and date filtering)
  - GET  /api/failures/:id          - Get specific failure details
  - GET  /api/statistics            - Get system statistics
  - GET  /api/leaderboard           - Get repository leaderboard
  - GET  /api/statistics/export     - Export statistics as JSON

Query parameters for /api/failures:
  - limit: Number of results per page (default: 50)
  - offset: Pagination offset (default: 0)
  - days: Number of days to look back (default: 30)

Example requests:
  curl http://localhost:${PORT}/api/failures?limit=10&days=7
  curl http://localhost:${PORT}/api/statistics
  curl http://localhost:${PORT}/api/leaderboard
  curl http://localhost:${PORT}/api/statistics/export -o export.json
    `);
  });
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startDashboard().catch(console.error);
}

export { startDashboard };
