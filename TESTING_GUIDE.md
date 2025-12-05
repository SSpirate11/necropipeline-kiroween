# 🧪 End-to-End Testing Guide

This guide walks you through testing NecroPipeline with a real GitHub repository, webhooks, and CI/CD failures.

## 📋 Prerequisites Checklist

- ✅ **GitHub Token**: Valid (SSpirate11) with `repo` and `workflow` scopes
- ✅ **Gemini API**: Configured and tested
- ✅ **Build**: TypeScript compiles successfully
- ✅ **Tests**: 142/143 passing

## 🎯 Testing Workflow

### Step 1: Create Test Repository

We'll create `necropipeline-test` with a deliberate bug:

```bash
cd /tmp
mkdir necropipeline-test
cd necropipeline-test
git init
```

Create test files:
- `package.json` - Node.js project with test script
- `calculator.js` - Simple module WITH A BUG
- `calculator.test.js` - Test that will fail
- `.github/workflows/test.yml` - GitHub Actions workflow

### Step 2: Set Up Webhook Tunnel

Since we're testing locally, we need to expose the server:

**Option A: ngrok (Recommended)**
```bash
# Install ngrok
snap install ngrok
# or download from https://ngrok.com/download

# Start tunnel
ngrok http 3000
```

**Option B: localtunnel**
```bash
npm install -g localtunnel
lt --port 3000
```

You'll get a URL like: `https://abc123.ngrok-free.app`

### Step 3: Configure GitHub Webhook

1. Go to: `https://github.com/SSpirate11/necropipeline-test/settings/hooks`
2. Click "Add webhook"
3. Configure:
   - **Payload URL**: `https://YOUR-NGROK-URL/webhook`
   - **Content type**: `application/json`
   - **Secret**: `necropipeline_webhook_secret_2025`
   - **Events**: Select "Let me select individual events"
     - ✅ Workflow runs
     - ✅ Check runs
   - **Active**: ✅ Checked

### Step 4: Start NecroPipeline

```bash
cd /home/sspirate/Desktop/kiroween
npm run dev
```

Watch for:
```
🤖 Initializing Google Gemini service...
✓ AI service initialized: Google Gemini
🎃 NecroPipeline server listening on port 3000
```

### Step 5: Push Failing Code

```bash
cd /tmp/necropipeline-test
git add .
git commit -m "Add calculator with bug"
git push origin main
```

GitHub Actions will:
1. ❌ Run tests
2. ❌ Fail on calculator bug
3. 🔔 Send webhook to NecroPipeline

### Step 6: Watch the Magic ✨

**NecroPipeline will:**
1. 📥 Receive webhook from GitHub
2. 📊 Parse failure logs
3. 🤖 Generate AI fix using Gemini
4. 🔧 Create branch `necro-fix-{timestamp}`
5. 💾 Apply patches
6. 🔀 Open Pull Request

**You should see:**
```
🔔 Webhook received: workflow_run
📊 Failure detected: Test suite failed
🔍 Parsing error logs...
🤖 Generating AI fix...
✨ Fix generated: 1 patch
🌿 Creating branch: necro-fix-1733345678
💾 Applying patches...
🔀 Creating Pull Request...
✅ PR created: #1
```

### Step 7: Verify Results

1. **Check GitHub**: https://github.com/SSpirate11/necropipeline-test/pulls
2. **Review PR**: See AI-generated fix
3. **Merge & Test**: CI should pass! ✅

## 🐛 The Test Bug

**calculator.js** (BROKEN):
```javascript
function add(a, b) {
  return a + b - 1; // BUG: Subtracting 1!
}
module.exports = { add };
```

**calculator.test.js**:
```javascript
const { add } = require('./calculator');
test('adds 1 + 2 to equal 3', () => {
  expect(add(1, 2)).toBe(3); // WILL FAIL!
});
```

**Expected AI Fix**:
```javascript
function add(a, b) {
  return a + b; // Fixed!
}
```

## 📊 Expected Timeline

1. **Push code**: 0:00
2. **GitHub Actions starts**: 0:05
3. **Tests fail**: 0:30
4. **Webhook sent**: 0:31
5. **NecroPipeline receives**: 0:32
6. **AI generates fix**: 0:35
7. **PR created**: 0:40

**Total: ~40 seconds** from push to PR! 🚀

## 🔍 Debugging

### Check Webhook Delivery
- GitHub → Settings → Webhooks → Recent Deliveries
- Look for 200 response

### Check NecroPipeline Logs
```bash
# Server should show:
POST /webhook 200
```

### Check Database
```bash
sqlite3 data/necropipeline.db "SELECT * FROM failure_events ORDER BY timestamp DESC LIMIT 1;"
```

## 💡 Tips

1. **Keep ngrok running** - Don't close the tunnel during test
2. **Watch both terminals** - NecroPipeline logs + ngrok traffic
3. **Check GitHub Actions** - See the actual failure logs
4. **Monitor API usage** - Gemini free tier has limits

## 🎉 Success Criteria

- ✅ Webhook received (200 response)
- ✅ Failure parsed correctly
- ✅ AI fix generated
- ✅ Branch created
- ✅ PR opened with fix
- ✅ Tests pass after merge

---

**Ready to test? Let's create the repository!** 🚀
