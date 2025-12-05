/**
 * NecroPipeline - AI-powered CI/CD pipeline resurrection system
 * Main entry point
 * 
 * Requirements: 8.1, 8.2
 */

import { loadAndValidateConfig, getWebhookInstructions } from './config/index.js';
import { initializeDatabase } from './storage/index.js';
import { createPipelineMonitor } from './monitor/index.js';
import { createLogParser } from './parser/index.js';
import { createFixGenerator } from './generator/index.js';
import { createPRAutomator } from './automator/index.js';
import { createOrchestrator } from './orchestrator.js';
import { RealtimeUpdateManager } from './dashboard/realtime.js';
import { createDashboardRouter } from './dashboard/index.js';
import express, { type Request, type Response } from 'express';

/**
 * Main application class
 * Coordinates system startup and shutdown
 * Requirements: 8.1
 */
class NecroPipelineApp {
  private monitor?: any;
  private orchestrator?: any;
  private realtimeManager?: RealtimeUpdateManager;
  private dashboardApp?: express.Application;
  private dashboardServer?: any;

  /**
   * Initialize and start the NecroPipeline system
   * Requirements: 8.1
   */
  async start(): Promise<void> {
    console.log('🎃 NecroPipeline - Resurrecting failed pipelines...\n');

    try {
      // Step 1: Load and validate configuration
      console.log('📋 Loading configuration...');
      const config = await loadAndValidateConfig();
      console.log('✓ Configuration validated\n');

      // Step 2: Initialize database
      console.log('💾 Initializing database...');
      initializeDatabase(config.databasePath);
      console.log('✓ Database initialized\n');

      // Step 3: Create component instances
      console.log('🔧 Creating components...');
      
      const monitor = createPipelineMonitor({
        githubToken: config.githubToken,
        webhookSecret: config.webhookSecret,
        pollingEnabled: config.pollingEnabled,
        pollingInterval: config.pollingInterval,
        monitoredRepositories: config.monitoredRepositories,
        port: config.port,
      });

      const parser = createLogParser({
        githubToken: config.githubToken,
      });

      const generator = createFixGenerator({
        githubToken: config.githubToken,
        aiProvider: config.aiProvider,
        openaiApiKey: config.openaiApiKey,
        openaiModel: config.openaiModel,
        geminiApiKey: config.geminiApiKey,
        geminiModel: config.geminiModel,
      });

      const automator = createPRAutomator(config.githubToken);

      console.log('✓ Components created\n');

      // Step 4: Create orchestrator
      console.log('🎭 Creating orchestrator...');
      const orchestrator = createOrchestrator({
        monitor,
        parser,
        generator,
        automator,
        processingIntervalMs: 5000, // Check for new events every 5 seconds
      });
      console.log('✓ Orchestrator created\n');

      // Step 5: Start webhook listener/polling
      console.log('👂 Starting pipeline monitor...');
      await monitor.start();
      console.log('✓ Pipeline monitor started\n');

      // Step 6: Set up dashboard and WebSocket
      console.log('📊 Setting up dashboard...');
      this.dashboardApp = express();
      
      // Create dashboard API router
      const dashboardRouter = createDashboardRouter();
      
      // Mount dashboard routes
      this.dashboardApp.use('/api', dashboardRouter);
      
      // Health check
      this.dashboardApp.get('/health', (_req: Request, res: Response) => {
        const status = orchestrator.getStatus();
        res.json({
          status: 'ok',
          orchestrator: status,
          timestamp: new Date().toISOString(),
        });
      });

      // Start dashboard server
      this.dashboardServer = this.dashboardApp.listen(config.port + 1, () => {
        console.log(`✓ Dashboard API listening on port ${config.port + 1}\n`);
      });

      // Initialize WebSocket for real-time updates
      this.realtimeManager = new RealtimeUpdateManager();
      this.realtimeManager.initialize(this.dashboardServer);
      console.log('✓ Real-time updates enabled\n');

      // Step 7: Start orchestrator
      console.log('🚀 Starting orchestrator...');
      await orchestrator.start();
      console.log('✓ Orchestrator started\n');

      // Store references for shutdown
      this.monitor = monitor;
      this.orchestrator = orchestrator;

      // Display webhook instructions if webhook secret is configured
      if (config.webhookSecret) {
        const webhookUrl = `http://localhost:${config.port}/webhook/github`;
        console.log(getWebhookInstructions(webhookUrl, config.webhookSecret));
        console.log('\n');
      }

      console.log('═══════════════════════════════════════════════════════════');
      console.log('🎃 NecroPipeline is now running!');
      console.log('═══════════════════════════════════════════════════════════');
      console.log(`📡 Webhook endpoint: http://localhost:${config.port}/webhook/github`);
      console.log(`📊 Dashboard API: http://localhost:${config.port + 1}/api`);
      console.log(`🔌 WebSocket: ws://localhost:${config.port + 1}/ws`);
      console.log(`🔍 Health check: http://localhost:${config.port + 1}/health`);
      
      if (config.pollingEnabled) {
        console.log(`⏱️  Polling enabled: every ${config.pollingInterval} seconds`);
      }
      
      console.log('═══════════════════════════════════════════════════════════\n');
      console.log('Waiting for pipeline failures to resurrect...\n');

    } catch (error) {
      console.error('❌ Failed to start NecroPipeline:', error);
      
      if (error instanceof Error && 'remediation' in error) {
        console.error('\n💡 Remediation:', (error as any).remediation);
      }
      
      process.exit(1);
    }
  }

  /**
   * Gracefully shutdown the system
   * Requirements: 8.1
   */
  async shutdown(): Promise<void> {
    console.log('\n🛑 Shutting down NecroPipeline...');

    try {
      // Stop orchestrator
      if (this.orchestrator) {
        await this.orchestrator.stop();
        console.log('✓ Orchestrator stopped');
      }

      // Stop monitor
      if (this.monitor) {
        await this.monitor.stop();
        console.log('✓ Monitor stopped');
      }

      // Close WebSocket
      if (this.realtimeManager) {
        this.realtimeManager.close();
        console.log('✓ WebSocket closed');
      }

      // Close dashboard server
      if (this.dashboardServer) {
        await new Promise<void>((resolve) => {
          this.dashboardServer.close(() => {
            console.log('✓ Dashboard server closed');
            resolve();
          });
        });
      }

      // Close database
      const { closeDatabase } = await import('./storage/index.js');
      closeDatabase();
      console.log('✓ Database closed');

      console.log('\n👻 NecroPipeline has been laid to rest. Goodbye!\n');
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  }
}

/**
 * Main entry point
 * Requirements: 8.1
 */
async function main(): Promise<void> {
  const app = new NecroPipelineApp();

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    await app.shutdown();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await app.shutdown();
    process.exit(0);
  });

  // Start the application
  await app.start();
}

// Run the application
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

export { NecroPipelineApp };
