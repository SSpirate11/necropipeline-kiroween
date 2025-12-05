# NecroPipeline Agent Hooks

This directory contains Kiro agent hooks that automate the pipeline resurrection workflow. Hooks allow the NecroPipeline system to automatically trigger AI agent actions when specific events occur.

## Available Hooks

### 1. GitHub Webhook Event Handler
**File:** `webhook-event-hook.json`

**Purpose:** Automatically processes GitHub Actions webhook events when pipeline failures are detected.

**Trigger:** When a message containing "webhook_received" is sent to the agent

**Action:** Sends a message to the agent with instructions to:
- Extract failure details from the webhook payload
- Validate the webhook signature
- Queue the failure event
- Persist to database
- Trigger log parsing

**Status:** Enabled by default

**Requirements:** 1.1, 1.2, 1.3, 1.4, 1.5

### 2. GitHub Actions Polling Scheduler
**File:** `polling-schedule-hook.json`

**Purpose:** Periodically polls the GitHub Actions API to check for pipeline failures when webhooks are not available.

**Trigger:** Scheduled interval (default: 60 seconds)

**Action:** Sends a message to the agent with instructions to:
- Query GitHub Actions API for recent workflow runs
- Filter for failed workflows
- Create failure events for new failures
- Queue and persist events

**Status:** Disabled by default (enable when webhooks are not available)

**Configuration:**
- `POLLING_ENABLED`: Set to `true` to enable polling mode
- `POLLING_INTERVAL`: Polling interval in seconds (30-300)

**Requirements:** 1.1, 6.5

## Using Hooks

### Viewing Hooks
1. Open the Kiro Explorer view
2. Navigate to the "Agent Hooks" section
3. View all configured hooks and their status

### Enabling/Disabling Hooks
1. Open the hook JSON file
2. Change the `enabled` field to `true` or `false`
3. Save the file
4. Hooks are automatically reloaded

### Creating New Hooks
1. Use the Command Palette: "Open Kiro Hook UI"
2. Or manually create a JSON file in `.kiro/hooks/`
3. Follow the hook schema (see examples above)

### Testing Hooks
1. Trigger the hook manually from the Agent Hooks view
2. Or send a message that matches the trigger pattern
3. Monitor the agent's response

## Hook Schema

```json
{
  "name": "Hook Name",
  "description": "What this hook does",
  "enabled": true,
  "trigger": {
    "type": "on_message | schedule | on_save | on_session_start",
    "pattern": "trigger pattern (for on_message)",
    "interval": "60s (for schedule)"
  },
  "action": {
    "type": "send_message | execute_command",
    "message": "Message to send to agent",
    "command": "Shell command to execute"
  },
  "context": {
    "includeFiles": ["files to include in context"],
    "includeSpecs": ["spec files to include"]
  },
  "metadata": {
    "category": "hook category",
    "priority": "high | medium | low",
    "requirements": ["requirement IDs"],
    "components": ["affected components"]
  }
}
```

## Hook Trigger Types

### on_message
Triggers when a message matching a pattern is sent to the agent.

**Example:**
```json
{
  "trigger": {
    "type": "on_message",
    "pattern": "webhook_received"
  }
}
```

### schedule
Triggers at regular intervals.

**Example:**
```json
{
  "trigger": {
    "type": "schedule",
    "interval": "60s"
  }
}
```

### on_save
Triggers when a file is saved.

**Example:**
```json
{
  "trigger": {
    "type": "on_save",
    "filePattern": "**/*.test.ts"
  }
}
```

### on_session_start
Triggers when a new agent session starts (on first message send).

**Example:**
```json
{
  "trigger": {
    "type": "on_session_start"
  }
}
```

## Hook Action Types

### send_message
Sends a message to the agent with instructions.

**Example:**
```json
{
  "action": {
    "type": "send_message",
    "message": "Process this webhook: {{message}}"
  }
}
```

### execute_command
Executes a shell command.

**Example:**
```json
{
  "action": {
    "type": "execute_command",
    "command": "npm test"
  }
}
```

## Context Inclusion

Hooks can include additional context files and specs:

```json
{
  "context": {
    "includeFiles": [
      ".kiro/steering/failure-patterns.md",
      ".kiro/steering/fix-generation-prompts.md"
    ],
    "includeSpecs": [
      ".kiro/specs/necro-pipeline/requirements.md",
      ".kiro/specs/necro-pipeline/design.md"
    ]
  }
}
```

This ensures the agent has all necessary context when processing the hook.

## Integration with NecroPipeline

### Webhook Flow
1. GitHub Actions sends webhook to NecroPipeline endpoint
2. Webhook handler receives and validates payload
3. Handler triggers the webhook event hook
4. Agent processes the failure event
5. Log parsing, fix generation, and PR creation follow

### Polling Flow
1. Polling scheduler triggers at configured interval
2. Agent queries GitHub Actions API
3. New failures are detected and queued
4. Each failure is processed through the pipeline
5. Statistics and dashboard are updated

## Configuration

### Environment Variables
- `POLLING_ENABLED`: Enable/disable polling mode (default: false)
- `POLLING_INTERVAL`: Polling interval in seconds (default: 60, range: 30-300)
- `GITHUB_TOKEN`: GitHub personal access token (required)
- `WEBHOOK_SECRET`: Secret for webhook validation (required for webhooks)

### Webhook Setup
1. Go to your GitHub repository settings
2. Navigate to Webhooks
3. Add a new webhook:
   - Payload URL: `https://your-domain.com/webhook`
   - Content type: `application/json`
   - Secret: Use the value from `WEBHOOK_SECRET` env var
   - Events: Select "Workflow runs" and "Check runs"
4. Save the webhook
5. The webhook event hook will automatically process incoming events

### Polling Setup
1. Set `POLLING_ENABLED=true` in your environment
2. Optionally set `POLLING_INTERVAL` (default: 60 seconds)
3. Enable the polling hook in `polling-schedule-hook.json`
4. Restart the NecroPipeline system
5. The polling hook will check for failures at the configured interval

## Troubleshooting

### Hook Not Triggering
- Check that the hook is enabled (`"enabled": true`)
- Verify the trigger pattern matches your use case
- Check the Kiro logs for hook execution errors
- Ensure required context files exist

### Webhook Hook Issues
- Verify webhook secret is configured correctly
- Check webhook signature validation
- Ensure webhook payload format matches expectations
- Review GitHub webhook delivery logs

### Polling Hook Issues
- Verify `POLLING_ENABLED` is set to `true`
- Check GitHub token has correct permissions
- Ensure polling interval is within valid range (30-300 seconds)
- Monitor API rate limits

## Best Practices

1. **Use webhooks when possible** - More efficient than polling
2. **Set appropriate polling intervals** - Balance between responsiveness and API rate limits
3. **Include necessary context** - Ensure hooks have access to steering documents and specs
4. **Test hooks thoroughly** - Verify hooks work as expected before deploying
5. **Monitor hook execution** - Check logs for errors and performance issues
6. **Keep hooks focused** - Each hook should have a single, clear purpose

## Related Documentation

- [Pipeline Monitor README](../../src/monitor/README.md)
- [Failure Patterns](../steering/failure-patterns.md)
- [Fix Generation Prompts](../steering/fix-generation-prompts.md)
- [Requirements](../specs/necro-pipeline/requirements.md)
- [Design](../specs/necro-pipeline/design.md)

## Future Enhancements

Potential future hooks:
- **PR Status Hook**: Trigger when PR status changes (merged, closed, checks pass/fail)
- **Learning Hook**: Trigger when a resurrection succeeds/fails to update learning data
- **Dashboard Update Hook**: Trigger when statistics need refreshing
- **Alert Hook**: Trigger when error rates exceed thresholds
- **Cleanup Hook**: Trigger periodically to clean up old data

---

The spirits of automation guide your pipelines back to life! 🎃👻
