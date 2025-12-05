# NecroPipeline Quick Start Guide 🎃

Get NecroPipeline up and running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- GitHub account with a repository
- 5 minutes of your time

## Step 1: Install (1 minute)

```bash
# Clone the repository
git clone https://github.com/yourusername/necropipeline.git
cd necropipeline

# Install dependencies
npm install
```

## Step 2: Configure (2 minutes)

### Get a GitHub Token

1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Give it a name: "NecroPipeline"
4. Select scopes:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `workflow` (Update GitHub Action workflows)
5. Click "Generate token"
6. Copy the token (starts with `ghp_`)

### Create Configuration

```bash
# Copy example configuration
cp .env.example .env

# Edit .env file
nano .env  # or use your favorite editor
```

**Minimal configuration:**

```bash
GITHUB_TOKEN=ghp_your_token_here
WEBHOOK_SECRET=$(openssl rand -hex 32)
```

That's it! The rest has sensible defaults.

## Step 3: Run (1 minute)

```bash
# Start NecroPipeline
npm run dev
```

You should see:

```
🎃 NecroPipeline starting...
✅ Database initialized at ./data/necropipeline.db
✅ GitHub API authenticated as yourusername
🔗 Webhook endpoint: http://localhost:3000/api/webhook
📊 Dashboard: http://localhost:3000
👻 Ready to resurrect pipelines!
```

## Step 4: Test (1 minute)

### Option A: Use Polling (Easiest)

Enable polling in `.env`:

```bash
POLLING_ENABLED=true
POLLING_INTERVAL=60
```

Restart NecroPipeline. It will now check for failures every 60 seconds.

### Option B: Set Up Webhook (Recommended)

For local development, use ngrok:

```bash
# In a new terminal
ngrok http 3000
```

Copy the ngrok URL (e.g., `https://abc123.ngrok.io`)

Configure webhook in GitHub:
1. Go to your repository → Settings → Webhooks → Add webhook
2. Payload URL: `https://abc123.ngrok.io/api/webhook`
3. Content type: `application/json`
4. Secret: (paste your `WEBHOOK_SECRET` from `.env`)
5. Events: Select "Check runs" and "Workflow runs"
6. Click "Add webhook"

## Step 5: Trigger a Failure

Create a test failure in your repository:

```bash
# In your test repository
mkdir -p test
cat > test/fail.test.ts << 'EOF'
import { describe, it, expect } from 'vitest';
import _ from 'lodash'; // Missing dependency!

describe('Test', () => {
  it('fails', () => {
    expect(_.isEmpty([])).toBe(true);
  });
});
EOF

git add test/fail.test.ts
git commit -m "Add failing test"
git push
```

## What Happens Next

1. **GitHub Actions runs** and fails (missing lodash)
2. **NecroPipeline detects** the failure (via webhook or polling)
3. **Logs are parsed** to identify the error
4. **AI generates a fix** (adds lodash to package.json)
5. **PR is created** automatically with the fix
6. **Dashboard updates** in real-time

Check the dashboard at http://localhost:3000 to see the magic! 🎃

## Next Steps

- 📖 Read the [full documentation](README.md)
- 🎬 Try the [complete demo](DEMO.md)
- 🏗️ Learn about the [architecture](.kiro/specs/necro-pipeline/design.md)
- 🔧 Customize [fix generation prompts](.kiro/steering/fix-generation-prompts.md)

## Troubleshooting

### "GitHub API authentication failed"

- Check your `GITHUB_TOKEN` is correct
- Verify the token has `repo` and `workflow` permissions
- Make sure the token hasn't expired

### "Webhook signature validation failed"

- Verify `WEBHOOK_SECRET` in `.env` matches GitHub webhook configuration
- Check the webhook secret doesn't have extra spaces or newlines

### "No failures detected"

- If using webhooks: Check webhook deliveries in GitHub Settings
- If using polling: Verify `POLLING_ENABLED=true` in `.env`
- Check the repository has GitHub Actions configured
- Verify the workflow actually failed

### "Database locked"

- Make sure only one instance of NecroPipeline is running
- Check file permissions on `data/necropipeline.db`

## Getting Help

- 🐛 [Report issues](https://github.com/yourusername/necropipeline/issues)
- 💬 [Ask questions](https://github.com/yourusername/necropipeline/discussions)
- 📖 [Read the docs](README.md)

---

**🎃 Happy resurrecting! May your pipelines never die! 👻**
