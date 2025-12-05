# Pipeline Monitor

The Pipeline Monitor component detects GitHub Actions pipeline failures via webhooks or polling.

## Features

- **Webhook Support**: Receives GitHub Actions webhook events for real-time failure detection
- **Polling Mode**: Falls back to API polling when webhooks are not available
- **Signature Validation**: Validates webhook signatures using HMAC-SHA256
- **Persistent Queue**: Stores failure events in database for durability
- **Concurrent Processing**: Handles multiple simultaneous failures

## Usage

```typescript
import { createPipelineMonitor } from './monitor/index.js';

const monitor = createPipelineMonitor({
  githubToken: 'ghp_your_token_here',
  webhookSecret: 'your_webhook_secret',
  pollingEnabled: false,
  pollingInterval: 60, // seconds (30-300)
  port: 3000,
});

// Start monitoring
await monitor.start();

// Stop monitoring
await monitor.stop();
```

## Webhook Setup

1. Go to your GitHub repository settings
2. Navigate to Webhooks → Add webhook
3. Set Payload URL to: `https://your-domain.com/webhook/github`
4. Set Content type to: `application/json`
5. Set Secret to your webhook secret
6. Select events: Workflow runs
7. Save webhook

## Polling Mode

When webhooks are not available, enable polling mode:

```typescript
const monitor = createPipelineMonitor({
  githubToken: 'ghp_your_token_here',
  pollingEnabled: true,
  pollingInterval: 60, // Check every 60 seconds
  port: 3000,
});
```

**Note**: Polling interval must be between 30 and 300 seconds.

## Requirements Implemented

- **1.1**: Automatic detection of GitHub Actions pipeline failures
- **1.2**: Extraction of workflow name, repository, commit SHA, and timestamp
- **1.3**: Queuing of multiple concurrent failures
- **1.5**: Webhook integration for workflow run completion events
- **6.2**: Webhook signature validation
- **6.5**: Polling interval configuration (30-300 seconds)
