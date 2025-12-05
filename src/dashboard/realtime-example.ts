/**
 * Example usage of Real-time Updates with WebSockets
 * Requirements: 5.5
 */

import { createServer } from 'http';
import { createDashboardApp, RealtimeUpdateManager, emitFailureDetected, emitParsingComplete, emitFixGenerated, emitPRCreated, emitResurrected } from './index.js';

/**
 * Example: Setting up WebSocket server with Express
 */
export function setupRealtimeExample() {
  // Create Express app with dashboard routes
  const app = createDashboardApp();

  // Create HTTP server
  const httpServer = createServer(app);

  // Initialize WebSocket manager
  const realtimeManager = new RealtimeUpdateManager();
  realtimeManager.initialize(httpServer);

  // Start server
  const PORT = 3000;
  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
    console.log(`Dashboard API: http://localhost:${PORT}/api`);
  });

  return { app, httpServer, realtimeManager };
}

/**
 * Example: Emitting status updates during pipeline processing
 */
export function examplePipelineProcessing() {
  const eventId = 'failure-event-123';

  // 1. Failure detected
  console.log('Step 1: Failure detected');
  emitFailureDetected(eventId, {
    repository: 'user/repo',
    workflowName: 'CI Pipeline',
    failureTime: new Date().toISOString()
  });

  // 2. Parsing complete
  setTimeout(() => {
    console.log('Step 2: Parsing complete');
    emitParsingComplete(eventId, {
      failureType: 'test_failure',
      errorMessage: 'Expected 5 to equal 6',
      affectedFiles: ['src/utils.test.ts']
    });
  }, 1000);

  // 3. Fix generated
  setTimeout(() => {
    console.log('Step 3: Fix generated');
    emitFixGenerated(eventId, {
      fixId: 'fix-456',
      confidenceScore: 0.85,
      explanation: 'The spirits reveal that the test assertion was incorrect...'
    });
  }, 2000);

  // 4. PR created
  setTimeout(() => {
    console.log('Step 4: PR created');
    emitPRCreated(eventId, {
      prUrl: 'https://github.com/user/repo/pull/42',
      prNumber: 42,
      title: '[NecroPipeline] Fix test_failure in src/utils.test.ts'
    });
  }, 3000);

  // 5. Resurrection success
  setTimeout(() => {
    console.log('Step 5: Resurrection success!');
    emitResurrected(eventId, {
      success: true,
      message: 'Pipeline risen from the dead! 🧟',
      resurrectionTime: new Date().toISOString()
    });
  }, 4000);
}

/**
 * Example: Client-side WebSocket connection (for frontend)
 */
export function exampleClientConnection() {
  // This would be used in the frontend React app
  const exampleClientCode = `
    // Connect to WebSocket server
    const ws = new WebSocket('ws://localhost:3000/ws');

    // Handle connection
    ws.onopen = () => {
      console.log('Connected to NecroPipeline real-time updates');
    };

    // Handle incoming messages
    ws.onmessage = (event) => {
      const update = JSON.parse(event.data);
      
      switch (update.type) {
        case 'failure_detected':
          console.log('New failure detected:', update.data);
          // Update UI to show new failure
          break;
          
        case 'parsing_complete':
          console.log('Parsing complete:', update.data);
          // Update UI to show parsing results
          break;
          
        case 'fix_generated':
          console.log('Fix generated:', update.data);
          // Show spell-casting animation
          break;
          
        case 'pr_created':
          console.log('PR created:', update.data);
          // Show PR link in UI
          break;
          
        case 'resurrected':
          console.log('Resurrection complete:', update.data);
          // Show tombstone cracking animation
          // Play spooky success sound
          break;
      }
    };

    // Handle errors
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    // Handle disconnection
    ws.onclose = () => {
      console.log('Disconnected from NecroPipeline');
      // Attempt to reconnect after delay
      setTimeout(() => {
        // Reconnect logic here
      }, 5000);
    };
  `;

  return exampleClientCode;
}

/**
 * Example: Integration with orchestrator
 */
export function exampleOrchestrationIntegration() {
  const integrationExample = `
    // In src/resilience/orchestrator.ts
    import { 
      emitFailureDetected, 
      emitParsingComplete, 
      emitFixGenerated, 
      emitPRCreated, 
      emitResurrected 
    } from '../dashboard/index.js';

    async function processFailureEvent(event: FailureEvent) {
      try {
        // Emit failure detected
        emitFailureDetected(event.id, {
          repository: event.repository,
          workflowName: event.workflowName,
          failureTime: event.failureTime
        });

        // Parse logs
        const parsedFailure = await logParser.parseLogs(event);
        emitParsingComplete(event.id, {
          failureType: parsedFailure.failureType,
          errorMessage: parsedFailure.errorMessage,
          affectedFiles: parsedFailure.affectedFiles
        });

        // Generate fix
        const fix = await fixGenerator.generateFix(parsedFailure);
        emitFixGenerated(event.id, {
          fixId: fix.id,
          confidenceScore: fix.confidenceScore,
          explanation: fix.explanation
        });

        // Create PR
        const pr = await prAutomator.createResurrectionPR(fix, event);
        emitPRCreated(event.id, {
          prUrl: pr.url,
          prNumber: pr.number,
          title: pr.title
        });

        // Mark as resurrected
        emitResurrected(event.id, {
          success: true,
          prUrl: pr.url,
          resurrectionTime: new Date()
        });

      } catch (error) {
        // Emit failure
        emitResurrected(event.id, {
          success: false,
          error: error.message
        });
      }
    }
  `;

  return integrationExample;
}

// Run example if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const { realtimeManager } = setupRealtimeExample();

  // Simulate pipeline processing after 2 seconds
  setTimeout(() => {
    console.log('\n--- Simulating pipeline processing ---\n');
    examplePipelineProcessing();
  }, 2000);

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    realtimeManager.close();
    process.exit(0);
  });
}
