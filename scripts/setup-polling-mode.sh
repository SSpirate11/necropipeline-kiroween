#!/bin/bash
# Alternative: Use GitHub polling mode instead of webhooks
# This is simpler for testing - no tunnel needed!

set -e

GITHUB_TOKEN="${GITHUB_TOKEN}"
REPO="SSpirate11/necropipeline-test"

echo "🔍 NecroPipeline Polling Mode Setup"
echo "===================================="
echo ""
echo "This mode checks GitHub Actions every 30 seconds"
echo "No webhook or tunnel needed!"
echo ""

# Update .env to enable polling
cat > /home/sspirate/Desktop/kiroween/.env.polling <<'EOF'
# NecroPipeline Configuration - POLLING MODE
# This configuration polls GitHub instead of using webhooks

# GitHub Configuration
GITHUB_TOKEN=your_github_token_here

# Server Configuration
PORT=3000
DATABASE_PATH=./data/necropipeline.db
LOG_LEVEL=info

# Monitoring Configuration - POLLING ENABLED
POLLING_ENABLED=true
POLLING_INTERVAL=30
MONITORED_REPOSITORIES=SSpirate11/necropipeline-test

# AI Configuration
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash

# Node Environment
NODE_ENV=development
EOF

echo "✅ Polling configuration created: .env.polling"
echo ""
echo "🚀 To use polling mode:"
echo "   1. cp .env.polling .env"
echo "   2. npm run dev"
echo "   3. Trigger a failure in the test repo"
echo "   4. NecroPipeline will detect it within 30 seconds!"
echo ""
echo "💡 This is easier for testing - no webhook setup needed!"
echo ""
