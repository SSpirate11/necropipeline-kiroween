# Configuration Module

This module handles loading and validating system configuration for NecroPipeline.

## Requirements

- **6.1**: GitHub token validation and API access testing
- **6.2**: Webhook secret configuration
- **6.4**: Configuration error messages with remediation suggestions

## Environment Variables

### Required

- `GITHUB_TOKEN`: GitHub personal access token with `repo` and `workflow` permissions
  - Must start with `ghp_` prefix
  - Must be at least 40 characters long
  - Generate at: https://github.com/settings/tokens

### Optional

- `WEBHOOK_SECRET`: Secret for validating GitHub webhook payloads (recommended 16+ characters)
- `POLLING_ENABLED`: Enable polling mode (`true` or `false`, default: `false`)
- `POLLING_INTERVAL`: Polling interval in seconds (30-300, default: `60`)
- `DATABASE_PATH`: Path to SQLite database (default: `./data/necropipeline.db`)
- `PORT`: Server port (default: `3000`)
- `LOG_LEVEL`: Logging level (default: `info`)
- `AI_PROVIDER`: AI provider for fix generation (default: `kiro`)

## Usage

```typescript
import { loadAndValidateConfig, ConfigurationError } from './config';

try {
  const config = await loadAndValidateConfig();
  console.log('Configuration loaded successfully');
  // Use config...
} catch (error) {
  if (error instanceof ConfigurationError) {
    console.error(`Configuration error in ${error.field}:`);
    console.error(error.message);
    console.error(`\nRemediation: ${error.remediation}`);
  }
}
```

## Webhook Setup

Generate a webhook secret and get configuration instructions:

```typescript
import { generateWebhookSecret, getWebhookInstructions } from './config';

const secret = generateWebhookSecret();
const instructions = getWebhookInstructions(
  'https://your-server.com/webhook',
  secret
);

console.log(instructions);
```

## Validation

The module performs the following validations:

1. **GitHub Token Format**: Validates prefix, length, and character set
2. **GitHub API Access**: Tests authentication and permissions
3. **Webhook Secret**: Validates minimum length (16 characters)
4. **Polling Interval**: Validates range (30-300 seconds)

All validation errors include:
- Clear error message
- Field name that failed validation
- Remediation suggestion with actionable steps

## Error Handling

The `ConfigurationError` class provides structured error information:

```typescript
class ConfigurationError extends Error {
  field: string;        // The configuration field that failed
  remediation: string;  // How to fix the issue
}
```

Example error output:

```
Configuration error in GITHUB_TOKEN:
Invalid GitHub token format: token must start with "ghp_" prefix

Remediation: Generate a new personal access token at 
https://github.com/settings/tokens with "repo" and "workflow" permissions
```
