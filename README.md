# NecroPipeline 🎃🤖

> *"From the depths of failed builds, the AI necromancer rises to resurrect your pipelines..."*

**AI-Powered CI/CD Pipeline Resurrection System** with a spooky Halloween theme. NecroPipeline uses advanced AI to automatically detect failed GitHub Actions pipelines, intelligently analyze failure logs, generate smart fixes, and submit pull requests to bring your pipelines back from the dead.

## 🤖 AI-Powered Features

- **Intelligent Log Analysis**: AI parses complex error logs and identifies root causes
- **Smart Fix Generation**: AI generates context-aware code fixes and configuration changes
- **Natural Language Explanations**: AI provides human-readable explanations of failures and fixes
- **Learning System**: AI improves over time by learning from successful and failed fixes
- **Pattern Recognition**: AI detects repeated failure patterns and suggests preventive measures

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

## 🌟 Core Features

- **🔍 Automatic Failure Detection**: Monitors GitHub Actions via webhooks or polling
- **🧠 AI-Powered Log Analysis**: Intelligent parsing and categorization of failures (tests, dependencies, syntax, linting, timeouts, env vars)
- **🤖 AI Fix Generation**: Uses advanced AI to generate targeted, context-aware fixes
- **💡 AI Explanations**: Natural language explanations of root causes and solutions
- **🔧 Automated PR Creation**: Creates pull requests with AI-generated fixes and detailed explanations
- **📊 Real-Time Dashboard**: Modern UI with live updates, statistics, and leaderboards
- **📈 AI Learning System**: Continuously improves fix accuracy based on success rates
- **🎯 Pattern Recognition**: AI detects repeated failures and suggests preventive measures
- **🎃 Dual Themes**: Toggle between Spooky Halloween mode and Professional mode

## 📋 Table of Contents

- [Quick Start](#-quick-start)
- [Architecture](#-architecture)
- [Configuration](#-configuration)
- [GitHub Webhook Setup](#-github-webhook-setup)
- [Running Locally](#-running-locally)
- [Demo Flow](#-demo-flow)
- [Project Structure](#-project-structure)
- [Development](#-development)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)
- [Security](#-security)
- [Contributing](#-contributing)

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.0.0 or higher
- **npm** or **yarn**
- **GitHub Personal Access Token** with the following permissions:
  - `repo` (full repository access)
  - `workflow` (update GitHub Actions workflows)
  - Generate at: https://github.com/settings/tokens
- **AI API Key** (choose one):
  - **Gemini API Key** (recommended) - Free tier available at: https://aistudio.google.com/app/apikey
  - **OpenAI API Key** - Get from: https://platform.openai.com/api-keys

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/necropipeline.git
cd necropipeline

# Install dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Quick Configuration

1. **Create a `.env` file** in the root directory:

```bash
cp .env.example .env
```

2. **Edit `.env`** with your credentials:

```bash
# REQUIRED: GitHub Configuration
GITHUB_TOKEN=your_github_personal_access_token_here

# REQUIRED: AI Configuration (choose one provider)
AI_PROVIDER=gemini                    # or 'openai'
GEMINI_API_KEY=your_gemini_api_key_here
# OPENAI_API_KEY=your_openai_key_here # uncomment if using OpenAI

# OPTIONAL: Webhook Configuration (for real-time updates)
WEBHOOK_SECRET=generate_with_openssl_rand_hex_32

# OPTIONAL: Server Configuration
PORT=3000
DATABASE_PATH=./data/necropipeline.db
LOG_LEVEL=info

# OPTIONAL: Polling Mode (if not using webhooks)
POLLING_ENABLED=false
POLLING_INTERVAL=60
```

3. **Generate a secure webhook secret** (optional, needed for webhooks):

```bash
openssl rand -hex 32
```

4. **Start the system**:

```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm run build
npm start
```

5. **Open the dashboard** at `http://localhost:3000`

### First-Time Setup Checklist

- [ ] Created `.env` file from `.env.example`
- [ ] Added GitHub Personal Access Token to `GITHUB_TOKEN`
- [ ] Added AI API key (`GEMINI_API_KEY` or `OPENAI_API_KEY`)
- [ ] Set `AI_PROVIDER` to match your API key (gemini/openai)
- [ ] (Optional) Generated webhook secret with `openssl rand -hex 32`
- [ ] (Optional) Configured GitHub webhook in repository settings
- [ ] Installed dependencies with `npm install`
- [ ] Started the application with `npm run dev`

## 🏗️ Architecture

NecroPipeline follows a modular architecture with five core components:

```mermaid
graph TB
    A[GitHub Actions] -->|Webhook/Polling| B[Pipeline Monitor]
    B -->|Failure Events| C[Log Parser]
    C -->|Parsed Failures| D[Fix Generator]
    D -->|Fix Patches| E[PR Automator]
    E -->|PR Created| F[Resurrection Dashboard]
    
    G[SQLite Database] -.->|Persistence| B
    G -.->|Persistence| C
    G -.->|Persistence| D
    G -.->|Persistence| E
    
    H[Learning System] -.->|Historical Data| D
    D -.->|Outcomes| H
    
    I[WebSocket] -.->|Real-time Updates| F
    
    style A fill:#f9f,stroke:#333,stroke-width:2px
    style F fill:#9f9,stroke:#333,stroke-width:2px
    style D fill:#ff9,stroke:#333,stroke-width:2px
```

### Component Overview

| Component | Responsibility | Key Technologies |
|-----------|---------------|------------------|
| **Pipeline Monitor** | Detects failures via webhooks or polling | Express.js, Octokit |
| **Log Parser** | Extracts errors and categorizes failures | Regex patterns, TypeScript |
| **Fix Generator** | Generates AI-powered fixes | Kiro AI, Prompt templates |
| **PR Automator** | Creates branches and submits PRs | Octokit, Git operations |
| **Dashboard** | Spooky-themed UI with real-time updates | React, WebSockets, CSS animations |
| **Storage** | Persists events, fixes, and learning data | SQLite (better-sqlite3) |
| **Learning System** | Tracks fix outcomes and improves accuracy | Pattern matching, confidence scoring |

### Data Flow

1. **Detection**: GitHub Actions sends webhook or system polls for failures
2. **Parsing**: Logs are fetched and parsed to extract error details
3. **Generation**: AI generates fixes based on failure type and context
4. **Automation**: Fix is applied to a new branch and PR is created
5. **Learning**: Outcome is recorded to improve future fix accuracy

## ⚙️ Configuration

### Environment Variables

Create a `.env` file with the following variables:

#### Required Variables

| Variable | Description | Example | Where to Get |
|----------|-------------|---------|--------------|
| `GITHUB_TOKEN` | GitHub personal access token with repo and workflow permissions | `ghp_abc123...` | [Generate here](https://github.com/settings/tokens) |
| `AI_PROVIDER` | AI provider for fix generation | `gemini` or `openai` | Choose based on your API key |
| `GEMINI_API_KEY` | Google Gemini API key (if using Gemini) | `AIzaSy...` | [Get free key](https://aistudio.google.com/app/apikey) |
| `OPENAI_API_KEY` | OpenAI API key (if using OpenAI) | `sk-...` | [Get key](https://platform.openai.com/api-keys) |

#### Optional Variables

| Variable | Description | Default | Valid Range |
|----------|-------------|---------|-------------|
| `WEBHOOK_SECRET` | Secret for validating GitHub webhook signatures | - | Generate with `openssl rand -hex 32` |
| `PORT` | Server port for webhook endpoint and dashboard | `3000` | `1024-65535` |
| `DATABASE_PATH` | Path to SQLite database file | `./data/necropipeline.db` | Any valid file path |
| `POLLING_ENABLED` | Enable polling mode (fallback if webhooks unavailable) | `false` | `true`, `false` |
| `POLLING_INTERVAL` | Polling interval in seconds (only if polling enabled) | `60` | `30-300` |
| `MONITORED_REPOSITORIES` | Comma-separated list of repos to monitor (polling mode) | - | `owner/repo1,owner/repo2` |
| `LOG_LEVEL` | Logging verbosity | `info` | `error`, `warn`, `info`, `debug` |
| `GEMINI_MODEL` | Gemini model to use | `gemini-2.0-flash` | Any supported Gemini model |
| `NODE_ENV` | Node environment | `development` | `development`, `production` |

### Example Configuration Files

#### Minimal `.env` (Gemini + Webhooks)

```bash
# GitHub Configuration
GITHUB_TOKEN=your_github_token_here

# AI Configuration
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
```

#### Full `.env` (All Options)

```bash
# GitHub Configuration
GITHUB_TOKEN=your_github_token_here
WEBHOOK_SECRET=your_webhook_secret_here

# Server Configuration
PORT=3000
DATABASE_PATH=./data/necropipeline.db
LOG_LEVEL=info

# Monitoring Configuration
POLLING_ENABLED=false
POLLING_INTERVAL=60
MONITORED_REPOSITORIES=owner/repo1,owner/repo2

# AI Configuration
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash

# Node Environment
NODE_ENV=development
```

#### Polling Mode `.env` (No Webhooks Needed)

```bash
# GitHub Configuration
GITHUB_TOKEN=your_github_token_here

# AI Configuration
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here

# Polling Configuration
POLLING_ENABLED=true
POLLING_INTERVAL=30
MONITORED_REPOSITORIES=your-username/your-repo
```

#### How to Get API Keys

**GitHub Token:**
1. Go to https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. Give it a name (e.g., "NecroPipeline")
4. Select scopes: `repo` and `workflow`
5. Click "Generate token" and copy it

**Gemini API Key (Recommended - Free):**
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API key"
3. Copy the key starting with `AIzaSy...`

**OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Click "Create new secret key"
3. Copy the key starting with `sk-...`

## 🔗 GitHub Webhook Setup

To receive real-time failure notifications, configure a GitHub webhook:

### Step 1: Get Your Webhook URL

Your webhook URL will be: `https://your-domain.com/api/webhook`

For local development with a public URL, use a tunneling service:

```bash
# Using ngrok
ngrok http 3000

# Your webhook URL will be: https://abc123.ngrok.io/api/webhook
```

### Step 2: Configure Webhook in GitHub

1. Go to your repository on GitHub
2. Navigate to **Settings** → **Webhooks** → **Add webhook**
3. Configure the webhook:

   - **Payload URL**: `https://your-domain.com/api/webhook`
   - **Content type**: `application/json`
   - **Secret**: Your `WEBHOOK_SECRET` from `.env`
   - **Which events**: Select "Let me select individual events"
     - ✅ Check runs
     - ✅ Workflow runs
   - **Active**: ✅ Checked

4. Click **Add webhook**

### Step 3: Verify Webhook

1. Trigger a workflow failure in your repository
2. Check the webhook delivery in GitHub Settings → Webhooks → Recent Deliveries
3. Verify the NecroPipeline dashboard shows the failure

### Polling Mode (Alternative)

If webhooks are not available, enable polling mode:

```bash
# In .env
POLLING_ENABLED=true
POLLING_INTERVAL=60  # Check every 60 seconds
```

**Note**: Polling uses more GitHub API quota and has higher latency than webhooks.

## 💻 Running Locally

### Development Mode

```bash
# Start backend with hot reload
npm run dev

# In another terminal, start frontend
cd frontend
npm run dev
```

- Backend API: `http://localhost:3000`
- Frontend Dashboard: `http://localhost:5173` (Vite dev server)
- WebSocket: `ws://localhost:3000`

### Production Mode

```bash
# Build backend
npm run build

# Build frontend
cd frontend
npm run build
cd ..

# Start production server
npm start
```

- Full application: `http://localhost:3000`

### Database Setup

The database is automatically created on first run. To reset:

```bash
# Remove existing database
rm -rf data/necropipeline.db

# Restart the application (database will be recreated)
npm run dev
```

### Viewing Logs

```bash
# Follow logs in development
npm run dev

# View logs with specific level
LOG_LEVEL=debug npm run dev

# Production logs
npm start 2>&1 | tee necropipeline.log
```

## 🎬 Demo Flow

Here's a complete example showing the failure → fix → PR → success flow:

### Scenario: Missing Dependency Error

#### 1. Trigger a Failure

Create a test file that imports a missing package:

```typescript
// test/example.test.ts
import { describe, it, expect } from 'vitest';
import _ from 'lodash'; // ❌ lodash not in package.json

describe('Example Test', () => {
  it('should use lodash', () => {
    expect(_.isEmpty([])).toBe(true);
  });
});
```

Commit and push to trigger GitHub Actions.

#### 2. NecroPipeline Detects Failure

```
🎃 Pipeline Monitor receives webhook
📋 Event queued: workflow_run failed
```

Dashboard shows:
```
┌─────────────────────────────────────────┐
│ 💀 New Failure Detected                 │
│ Repo: myorg/myrepo                      │
│ Workflow: CI Tests                      │
│ Status: 🔍 Analyzing...                 │
└─────────────────────────────────────────┘
```

#### 3. Log Parser Extracts Error

```
🧙 Log Parser analyzing failure logs...
📜 Error found: Cannot find module 'lodash'
🏷️  Categorized as: dependency_error
```

#### 4. Fix Generator Creates Fix

```
✨ Fix Generator crafting resurrection spell...
🔮 AI analyzing error context...
📝 Generated fix for package.json:

{
  "dependencies": {
    "lodash": "^4.17.21"
  }
}

💯 Confidence: 0.95 (based on 42 similar successful fixes)
```

#### 5. PR Automator Submits PR

```
🌿 Creating branch: necro-fix-1702345678
📤 Committing fix to branch
🎯 Creating pull request...

PR Created: #123
Title: 🎃 [NecroPipeline] Fix dependency_error in CI Tests
URL: https://github.com/myorg/myrepo/pull/123
```

PR Body:
```markdown
## 🎃 Pipeline Resurrection Spell

The spirits have detected a disturbance in your CI/CD realm...

### 👻 Original Error
```
Cannot find module 'lodash'
```

### 🔍 Root Cause
The ancient logs speak of a missing dependency. The package `lodash` 
is invoked in your code but not declared in the sacred package.json.

### 🔧 Applied Fix
Added `lodash@^4.17.21` to dependencies in package.json

### 📊 Confidence Score
95% (based on 42 similar successful resurrections)

### 🔗 Links
- [Workflow Run](https://github.com/myorg/myrepo/actions/runs/123456)
- [Failure Logs](https://github.com/myorg/myrepo/actions/runs/123456/logs)

---
*Resurrected by NecroPipeline 🎃 | [View Dashboard](http://localhost:3000)*
```

#### 6. Dashboard Updates in Real-Time

```
┌─────────────────────────────────────────┐
│ ✅ Pipeline Resurrected!                │
│ Repo: myorg/myrepo                      │
│ Workflow: CI Tests                      │
│ Fix: Added lodash dependency            │
│ PR: #123                                │
│ Time: 23 seconds                        │
│ Status: 🎉 Awaiting merge               │
└─────────────────────────────────────────┘
```

#### 7. Merge and Verify

1. Review the PR on GitHub
2. Merge the PR
3. GitHub Actions runs again
4. ✅ Tests pass!

#### 8. Learning System Records Success

```
📚 Recording successful resurrection...
✅ Pattern saved: dependency_error + "Cannot find module" → Add to package.json
📈 Confidence for similar fixes increased to 0.96
```

### Running the Demo

```bash
# 1. Start NecroPipeline
npm run dev

# 2. In another terminal, trigger a test failure
cd test-repo
git add test/failing-test.ts
git commit -m "Add test with missing dependency"
git push

# 3. Watch the dashboard at http://localhost:3000
# 4. See the PR created automatically
# 5. Merge the PR and watch tests pass
```

## 📁 Project Structure

```
necropipeline/
├── .kiro/                          # Kiro configuration
│   ├── hooks/                      # Agent hooks for automation
│   │   ├── webhook-event-hook.json
│   │   └── polling-schedule-hook.json
│   ├── specs/                      # Feature specifications
│   │   └── necro-pipeline/
│   │       ├── requirements.md
│   │       ├── design.md
│   │       └── tasks.md
│   └── steering/                   # AI steering documents
│       ├── fix-generation-prompts.md
│       └── failure-patterns.md
├── frontend/                       # React dashboard
│   ├── src/
│   │   ├── components/            # UI components
│   │   │   ├── Header.tsx
│   │   │   ├── FailureList.tsx
│   │   │   ├── FailureCard.tsx
│   │   │   ├── Statistics.tsx
│   │   │   ├── Leaderboard.tsx
│   │   │   └── AudioPlayer.tsx
│   │   ├── App.tsx
│   │   ├── types.ts
│   │   └── main.tsx
│   ├── index.html
│   └── package.json
├── src/                            # Backend source code
│   ├── automator/                 # PR creation and automation
│   │   ├── index.ts
│   │   └── automator.test.ts
│   ├── config/                    # Configuration management
│   │   ├── index.ts
│   │   └── config.test.ts
│   ├── dashboard/                 # Dashboard API endpoints
│   │   ├── index.ts
│   │   ├── realtime.ts
│   │   └── dashboard.test.ts
│   ├── generator/                 # AI-powered fix generation
│   │   ├── index.ts
│   │   ├── prompts.ts
│   │   ├── explanation.ts
│   │   ├── validators.ts
│   │   ├── dependency-fix.ts
│   │   ├── syntax-fix.ts
│   │   ├── lint-fix.ts
│   │   ├── timeout-fix.ts
│   │   └── env-var-fix.ts
│   ├── monitor/                   # Failure detection
│   │   ├── index.ts
│   │   └── monitor.test.ts
│   ├── notifications/             # Spooky notifications
│   │   ├── index.ts
│   │   └── notifications.test.ts
│   ├── parser/                    # Log parsing
│   │   ├── index.ts
│   │   ├── test-parser.ts
│   │   ├── dependency-parser.ts
│   │   ├── syntax-parser.ts
│   │   └── parser.test.ts
│   ├── resilience/                # Error handling
│   │   ├── retry.ts
│   │   ├── circuit-breaker.ts
│   │   ├── error-isolation.ts
│   │   ├── dead-letter-queue.ts
│   │   └── orchestrator.ts
│   ├── storage/                   # Database operations
│   │   ├── database.ts
│   │   ├── failure-events.ts
│   │   ├── parsed-failures.ts
│   │   ├── fixes.ts
│   │   ├── pull-requests.ts
│   │   ├── learning.ts
│   │   └── storage.test.ts
│   ├── types/                     # TypeScript definitions
│   │   └── index.ts
│   ├── index.ts                   # Main entry point
│   └── orchestrator.ts            # Event processing pipeline
├── data/                          # Database files (gitignored)
│   └── necropipeline.db
├── .env                           # Environment configuration
├── .env.example                   # Example configuration
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```

## 🛠️ Development

### Available Scripts

```bash
# Development
npm run dev              # Start with hot reload
npm run build            # Build for production
npm start                # Run production build

# Testing
npm test                 # Run all tests once
npm run test:watch       # Run tests in watch mode

# Code Quality
npm run lint             # Lint TypeScript files
npm run format           # Format code with Prettier

# Frontend
cd frontend
npm run dev              # Start frontend dev server
npm run build            # Build frontend for production
```

### Adding New Failure Types

1. **Add pattern to parser** (`src/parser/index.ts`):
```typescript
const NEW_TYPE_PATTERNS = {
  marker: /NEW_ERROR_PATTERN/i,
  // ... more patterns
};
```

2. **Add fix generator** (`src/generator/new-type-fix.ts`):
```typescript
export async function generateNewTypeFix(failure: ParsedFailure): Promise<GeneratedFix> {
  // Implementation
}
```

3. **Update steering document** (`.kiro/steering/failure-patterns.md`):
```markdown
### New Failure Type
**Indicators**: ...
**Patterns**: ...
```

4. **Add tests** (`src/parser/parser.test.ts`, `src/generator/generator.test.ts`)

### Code Style Guidelines

- Use TypeScript strict mode
- Follow ESLint and Prettier configurations
- Write descriptive variable and function names
- Add JSDoc comments for public APIs
- Keep functions small and focused
- Use async/await over promises
- Handle errors explicitly

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test src/parser/parser.test.ts

# Run with coverage
npm test -- --coverage
```

### Test Structure

- **Unit Tests**: Test individual functions and components
- **Property-Based Tests**: Test universal properties with fast-check (100+ iterations)
- **Integration Tests**: Test end-to-end flows

### Writing Tests

```typescript
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

// Unit test
describe('parseFailure', () => {
  it('should extract error message from log', () => {
    const log = 'ERROR: Something went wrong';
    const result = parseFailure(log);
    expect(result.errorMessage).toBe('Something went wrong');
  });
});

// Property-based test
describe('parseFailure properties', () => {
  it('should always return valid FailureType', () => {
    fc.assert(fc.property(
      fc.string(),
      (log) => {
        const result = parseFailure(log);
        expect(VALID_FAILURE_TYPES).toContain(result.failureType);
      }
    ), { numRuns: 100 });
  });
});
```

## 🚀 Deployment

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t necropipeline .
docker run -p 3000:3000 --env-file .env necropipeline
```

### Environment-Specific Configuration

#### Production

```bash
NODE_ENV=production
LOG_LEVEL=warn
DATABASE_PATH=/var/lib/necropipeline/db.sqlite
```

#### Staging

```bash
NODE_ENV=staging
LOG_LEVEL=info
DATABASE_PATH=./data/staging.db
```

### Health Checks

```bash
# Health check endpoint
curl http://localhost:3000/health

# Response
{
  "status": "healthy",
  "uptime": 3600,
  "database": "connected",
  "github": "authenticated"
}
```

### Monitoring

```bash
# Metrics endpoint (Prometheus format)
curl http://localhost:3000/metrics
```

Key metrics:
- `necro_failures_total`: Total failures detected
- `necro_resurrections_total`: Total PRs created
- `necro_success_rate`: Resurrection success rate
- `necro_processing_time`: Average processing time

## 🔧 Troubleshooting

### Common Issues

#### Webhook Not Receiving Events

**Symptoms**: No failures appear in dashboard after workflow fails

**Solutions**:
1. Verify webhook URL is publicly accessible
2. Check webhook secret matches `.env` configuration
3. Review GitHub webhook delivery logs
4. Enable polling mode as fallback

```bash
POLLING_ENABLED=true
POLLING_INTERVAL=60
```

#### GitHub API Rate Limiting

**Symptoms**: Errors mentioning "rate limit exceeded"

**Solutions**:
1. Use authenticated requests (check `GITHUB_TOKEN`)
2. Implement caching for API responses
3. Increase polling interval
4. Use conditional requests with ETags

#### Database Locked Errors

**Symptoms**: "database is locked" errors in logs

**Solutions**:
1. Ensure only one instance is running
2. Use WAL mode for SQLite (enabled by default)
3. Check file permissions on database file

```bash
chmod 644 data/necropipeline.db
```

#### AI Fix Generation Timeouts

**Symptoms**: Fixes fail with timeout errors

**Solutions**:
1. Check AI provider connectivity
2. Reduce prompt size
3. Implement retry logic (already included)
4. Increase timeout in configuration

### Debug Mode

```bash
# Enable debug logging
LOG_LEVEL=debug npm run dev

# View detailed logs
tail -f necropipeline.log
```

### Getting Help

- 📖 [Design Documentation](.kiro/specs/necro-pipeline/design.md)
- 📋 [Requirements](.kiro/specs/necro-pipeline/requirements.md)
- 🐛 [Issue Tracker](https://github.com/yourusername/necropipeline/issues)
- 💬 [Discussions](https://github.com/yourusername/necropipeline/discussions)

## 🔒 Security

### Environment Variables & Secrets

**⚠️ IMPORTANT**: Never commit sensitive information to version control!

#### Protected Files (Already in .gitignore)

The following files are automatically ignored and will NOT be committed:
- `.env` - Your actual environment variables with secrets
- `.env.local`, `.env.production`, etc. - All environment files except `.env.example`
- `*.log` - All log files
- `*.db` - Database files
- `*.pid` - Process ID files

#### Safe to Commit

- `.env.example` - Template file with placeholder values
- `.gitignore` - Ensures sensitive files are not committed

#### Best Practices

1. **Never hardcode secrets** in source code
2. **Use environment variables** for all sensitive data (API keys, tokens)
3. **Generate strong secrets**: 
   ```bash
   openssl rand -hex 32
   ```
4. **Rotate credentials regularly**, especially if exposed
5. **Use different tokens** for development and production
6. **Limit token permissions** to only what's needed
7. **Monitor token usage** in GitHub Settings → Developer settings

#### If You Accidentally Commit Secrets

1. **Immediately revoke** the exposed token/key:
   - GitHub: https://github.com/settings/tokens
   - Gemini: https://aistudio.google.com/app/apikey
2. **Generate new credentials** and update your `.env` file
3. **Remove from git history**:
   ```bash
   # Use git filter-repo or BFG Repo-Cleaner
   git filter-repo --invert-paths --path .env
   ```
4. **Force push** (if safe to do so): 
   ```bash
   git push --force
   ```

#### Security Checklist Before Pushing

- [ ] `.env` file is NOT staged (`git status` should not show it)
- [ ] No API keys or tokens in source code
- [ ] `.gitignore` includes all sensitive file patterns
- [ ] All secrets use environment variables
- [ ] `.env.example` only contains placeholder values

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Add tests for new functionality
5. Run tests and linting (`npm test && npm run lint`)
6. Commit with descriptive messages
7. Push to your fork
8. Open a pull request

### Development Setup

```bash
# Fork and clone
git clone https://github.com/yourusername/necropipeline.git
cd necropipeline

# Install dependencies
npm install

# Create feature branch
git checkout -b feature/my-feature

# Make changes and test
npm test

# Commit and push
git add .
git commit -m "Add amazing feature"
git push origin feature/my-feature
```

## 📄 License

ISC License - see [LICENSE](LICENSE) file for details

## 🎃 Acknowledgments

- Built with [Kiro AI](https://kiro.ai) for intelligent fix generation
- Inspired by the spooky season and the desire to resurrect dead pipelines
- Thanks to all contributors who help keep pipelines alive!

---

<div align="center">

**🎃 May your pipelines never die, and if they do, may they rise again! 👻**

*Built with 💀 by the NecroPipeline team*

</div>
