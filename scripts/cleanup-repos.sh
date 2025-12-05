#!/bin/bash

# Cleanup script - Delete all PRs and necro branches from demo repositories

GITHUB_USER="SSpirate11"
TOKEN="${GITHUB_TOKEN:-your_github_token_here}"

REPOS=(
  "lint-demo"
  "test-demo"
  "syntax-demo"
  "simple-demo"
)

echo "🧹 Cleaning up all demo repositories..."
echo ""

for REPO in "${REPOS[@]}"; do
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "📦 Cleaning: $REPO"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  
  # Close all open PRs
  echo "  🔒 Closing all open PRs..."
  PRS=$(curl -s -H "Authorization: token $TOKEN" \
    "https://api.github.com/repos/$GITHUB_USER/$REPO/pulls?state=open" | \
    jq -r '.[].number')
  
  if [ -n "$PRS" ]; then
    for PR in $PRS; do
      curl -s -X PATCH \
        -H "Authorization: token $TOKEN" \
        "https://api.github.com/repos/$GITHUB_USER/$REPO/pulls/$PR" \
        -d '{"state":"closed"}' > /dev/null
      echo "     ✓ Closed PR #$PR"
    done
  else
    echo "     No open PRs"
  fi
  
  # Delete all necro-fix branches
  echo "  🗑️  Deleting necro-fix branches..."
  BRANCHES=$(curl -s -H "Authorization: token $TOKEN" \
    "https://api.github.com/repos/$GITHUB_USER/$REPO/branches" | \
    jq -r '.[].name' | grep "^necro-fix-")
  
  if [ -n "$BRANCHES" ]; then
    for BRANCH in $BRANCHES; do
      curl -s -X DELETE \
        -H "Authorization: token $TOKEN" \
        "https://api.github.com/repos/$GITHUB_USER/$REPO/git/refs/heads/$BRANCH" > /dev/null
      echo "     ✓ Deleted branch: $BRANCH"
    done
  else
    echo "     No necro-fix branches"
  fi
  
  echo "  ✅ $REPO cleaned"
  echo ""
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ All repositories cleaned!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
