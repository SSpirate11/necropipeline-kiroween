/**
 * Pipeline Monitor Component
 * Detects GitHub Actions pipeline failures via webhooks or polling
 * Requirements: 1.1, 1.2, 1.3, 1.5, 6.2
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import { Octokit } from '@octokit/rest';
import type {
  PipelineMonitor,
  GitHubWebhookPayload,
  FailureEvent,
} from '../types/index.js';
import {
  saveFailureEvent,
  getFailureEventsByStatus,
  getFailureEventByRunId,
} from '../storage/failure-events.js';

/**
 * Configuration for the Pipeline Monitor
 */
export interface MonitorConfig {
  githubToken: string;
  webhookSecret?: string;
  pollingEnabled: boolean;
  pollingInterval: number; // seconds (30-300)
  monitoredRepositories?: string[]; // List of repositories to monitor (owner/repo)
  port: number;
}

/**
 * Failure event queue for processing
 */
class FailureEventQueue {
  /**
   * Add a failure event to the queue
   */
  add(event: Omit<FailureEvent, 'id'>): FailureEvent {
    return saveFailureEvent(event);
  }

  /**
   * Retrieve pending failure events from the queue
   */
  retrieve(): FailureEvent[] {
    return getFailureEventsByStatus('pending');
  }

  /**
   * Remove a failure event from the queue (by updating its status)
   */
  remove(_eventId: string): void {
    // Events are removed by updating their status in the storage layer
    // This is handled by updateFailureEventStatus in failure-events.ts
  }
}

/**
 * Pipeline Monitor implementation
 */
export class GitHubPipelineMonitor implements PipelineMonitor {
  private config: MonitorConfig;
  private octokit: Octokit;
  private app: express.Application;
  private server: any;
  private pollingTimer?: NodeJS.Timeout;
  private queue: FailureEventQueue;
  private isRunning: boolean = false;

  constructor(config: MonitorConfig) {
    this.config = config;
    this.octokit = new Octokit({ auth: config.githubToken });
    this.app = express();
    this.queue = new FailureEventQueue();
    this.setupWebhookEndpoint();
  }

  /**
   * Set up Express webhook endpoint
   */
  private setupWebhookEndpoint(): void {
    // Parse JSON bodies
    this.app.use(express.json());

    // Webhook endpoint for GitHub Actions events
    this.app.post(
      '/webhook/github',
      this.validateWebhookSignature.bind(this),
      this.handleWebhookRequest.bind(this)
    );

    // Health check endpoint
    this.app.get('/health', (_req: Request, res: Response) => {
      res.json({ status: 'ok', monitoring: this.isRunning });
    });
  }

  /**
   * Validate GitHub webhook signature using HMAC-SHA256
   * Requirements: 6.2
   */
  private validateWebhookSignature(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    if (!this.config.webhookSecret) {
      // If no secret is configured, skip validation
      next();
      return;
    }

    const signature = req.headers['x-hub-signature-256'] as string;
    if (!signature) {
      res.status(401).json({ error: 'Missing signature' });
      return;
    }

    const body = JSON.stringify(req.body);
    const hmac = crypto.createHmac('sha256', this.config.webhookSecret);
    const digest = 'sha256=' + hmac.update(body).digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest))) {
      res.status(401).json({ error: 'Invalid signature' });
      return;
    }

    next();
  }

  /**
   * Handle incoming webhook request
   */
  private async handleWebhookRequest(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      await this.handleWebhook(req.body as GitHubWebhookPayload);
      res.status(200).json({ status: 'received' });
    } catch (error) {
      console.error('Error handling webhook:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Handle GitHub Actions webhook payload
   * Requirements: 1.2, 1.3
   */
  async handleWebhook(payload: GitHubWebhookPayload): Promise<void> {
    // Handle workflow_run events
    if (payload.action && payload.workflow_run) {
      const { workflow_run } = payload;

      // Only process failed workflows
      if (workflow_run.conclusion === 'failure') {
        const event: Omit<FailureEvent, 'id'> = {
          repository: workflow_run.repository.full_name,
          workflowName: workflow_run.name,
          runId: workflow_run.id,
          commitSha: workflow_run.head_sha,
          failureTime: new Date(),
          status: 'pending',
        };

        // Add to queue (persists to database)
        this.queue.add(event);
      }
    }
  }

  /**
   * Poll GitHub Actions API for workflow failures
   * Requirements: 1.1, 6.5
   */
  async pollForFailures(): Promise<FailureEvent[]> {
    const failures: FailureEvent[] = [];

    try {
      // Check GitHub API rate limit before polling
      await this.checkRateLimit();

      let repos: Array<{ owner: { login: string }; name: string; full_name?: string }> = [];

      if (this.config.monitoredRepositories && this.config.monitoredRepositories.length > 0) {
        // Only monitor specified repositories
        console.log(`🔍 Checking workflow status for ${this.config.monitoredRepositories.join(', ')}`);
        
        for (const repoFullName of this.config.monitoredRepositories) {
          const [owner, repo] = repoFullName.split('/');
          if (owner && repo) {
            try {
              const { data: repoData } = await this.octokit.repos.get({ owner, repo });
              repos.push(repoData);
            } catch (error) {
              console.error(`Error fetching repository ${repoFullName}:`, error);
            }
          }
        }
      } else {
        // Fall back to all user repositories if no specific repos configured
        const { data: allRepos } = await this.octokit.repos.listForAuthenticatedUser(
          {
            per_page: 100,
            sort: 'updated',
          }
        );
        repos = allRepos;
      }

      // Check workflow runs for each repository
      for (const repo of repos) {
        try {
          const { data: workflowRuns } =
            await this.octokit.actions.listWorkflowRunsForRepo({
              owner: repo.owner.login,
              repo: repo.name,
              per_page: 10,
              status: 'failure',
            });

          for (const run of workflowRuns.workflow_runs) {
            // CRITICAL: Only monitor failures on the default branch (main/master)
            // Skip PR branches to avoid infinite loops of fix attempts
            const defaultBranch = (repo as any).default_branch || 'main';
            const isDefaultBranch = run.head_branch === defaultBranch;
            
            if (!isDefaultBranch) {
              continue; // Skip PR branch workflows
            }

            // Check if we've already processed this failure (by run_id, any status)
            const alreadyExists = getFailureEventByRunId(run.id);

            if (!alreadyExists && run.conclusion === 'failure') {
              const event: Omit<FailureEvent, 'id'> = {
                repository: repo.full_name || '',
                workflowName: run.name || 'Unknown Workflow',
                runId: run.id,
                commitSha: run.head_sha,
                failureTime: new Date(run.updated_at),
                status: 'pending',
              };

              const savedEvent = this.queue.add(event);
              failures.push(savedEvent);
            }
          }
        } catch (error) {
          // Skip repositories we can't access
          console.error(`Error polling ${repo.full_name}:`, error);
        }
      }
    } catch (error) {
      console.error('Error polling for failures:', error);
    }

    return failures;
  }

  /**
   * Validate polling interval
   */
  private validatePollingInterval(): void {
    if (!this.config.pollingEnabled) {
      return;
    }

    const interval = this.config.pollingInterval;
    if (interval < 30 || interval > 300) {
      throw new Error('Polling interval must be between 30 and 300 seconds');
    }
  }

  /**
   * Check GitHub API rate limit and warn if low
   */
  private async checkRateLimit(): Promise<void> {
    try {
      const { data } = await this.octokit.rateLimit.get();
      
      if (data.rate.remaining < 100) {
        const resetTime = new Date(data.rate.reset * 1000);
        console.warn(`⚠️  GitHub API rate limit low: ${data.rate.remaining}/${data.rate.limit} remaining`);
        console.warn(`   Resets at ${resetTime.toISOString()}`);
      }
      
      if (data.rate.remaining === 0) {
        const resetTime = new Date(data.rate.reset * 1000);
        const waitTime = Math.ceil((resetTime.getTime() - Date.now()) / 1000);
        throw new Error(`GitHub API rate limit exceeded. Resets in ${waitTime} seconds at ${resetTime.toISOString()}`);
      }
    } catch (error: any) {
      // If rate limit check fails, log but don't block
      if (error.message?.includes('rate limit exceeded')) {
        throw error;
      }
      console.warn('⚠️  Could not check rate limit:', error.message);
    }
  }

  /**
   * Start the polling scheduler
   */
  private startPolling(): void {
    if (!this.config.pollingEnabled) {
      return;
    }

    // Poll immediately, then on interval
    this.pollForFailures();

    this.pollingTimer = setInterval(() => {
      this.pollForFailures();
    }, this.config.pollingInterval * 1000);
  }

  /**
   * Stop the polling scheduler
   */
  private stopPolling(): void {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
      this.pollingTimer = undefined;
    }
  }

  /**
   * Start monitoring for pipeline failures
   * Requirements: 1.1
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    // Validate configuration before starting
    this.validatePollingInterval();

    // Start webhook server
    await new Promise<void>((resolve) => {
      this.server = this.app.listen(this.config.port, () => {
        console.log(`Pipeline Monitor listening on port ${this.config.port}`);
        resolve();
      });
    });

    // Start polling if enabled
    this.startPolling();

    this.isRunning = true;
  }

  /**
   * Stop monitoring
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    // Set this FIRST to prevent new polls from starting
    this.isRunning = false;

    // Stop polling
    this.stopPolling();

    // Stop webhook server
    if (this.server) {
      await new Promise<void>((resolve) => {
        this.server.close(() => {
          console.log('Pipeline Monitor stopped');
          resolve();
        });
      });
    }
  }

  /**
   * Get the failure event queue
   */
  getQueue(): FailureEventQueue {
    return this.queue;
  }
}

/**
 * Create a Pipeline Monitor instance
 */
export function createPipelineMonitor(
  config: MonitorConfig
): GitHubPipelineMonitor {
  return new GitHubPipelineMonitor(config);
}

