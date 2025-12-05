#!/bin/bash
# Script to create test repository for NecroPipeline
# This creates a GitHub repo with a deliberate bug to test the pipeline

set -e

GITHUB_TOKEN="${GITHUB_TOKEN}"
REPO_NAME="necropipeline-test"
GITHUB_USER="SSpirate11"

echo "🎃 Creating NecroPipeline Test Repository"
echo "=========================================="
echo ""

# Create temporary directory
TEST_DIR="/tmp/$REPO_NAME"
rm -rf "$TEST_DIR"
mkdir -p "$TEST_DIR"
cd "$TEST_DIR"

echo "📁 Creating project files..."

# Initialize git
git init
git config user.name "SSpirate11"
git config user.email "sspirate11@users.noreply.github.com"

# Create package.json
cat > package.json <<'EOF'
{
  "name": "necropipeline-test",
  "version": "1.0.0",
  "description": "Test repository for NecroPipeline AI resurrection",
  "main": "calculator.js",
  "scripts": {
    "test": "node calculator.test.js"
  },
  "keywords": ["test", "necropipeline"],
  "author": "SSpirate11",
  "license": "MIT"
}
EOF

# Create calculator.js WITH A BUG
cat > calculator.js <<'EOF'
/**
 * Simple calculator module
 * This has a BUG that NecroPipeline should fix!
 */

function add(a, b) {
  // BUG: Subtracting 1 from the sum!
  return a + b - 1;
}

function subtract(a, b) {
  return a - b;
}

function multiply(a, b) {
  return a * b;
}

function divide(a, b) {
  if (b === 0) {
    throw new Error('Division by zero');
  }
  return a / b;
}

module.exports = {
  add,
  subtract,
  multiply,
  divide
};
EOF

# Create test file that WILL FAIL
cat > calculator.test.js <<'EOF'
const { add, subtract, multiply, divide } = require('./calculator');

function test(description, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${description}`);
  } catch (error) {
    console.error(`❌ FAIL: ${description}`);
    console.error(`   ${error.message}`);
    process.exit(1);
  }
}

function expect(actual) {
  return {
    toBe(expected) {
      if (actual !== expected) {
        throw new Error(`Expected ${expected} but got ${actual}`);
      }
    }
  };
}

// This test WILL FAIL because of the bug!
test('adds 1 + 2 to equal 3', () => {
  expect(add(1, 2)).toBe(3);
});

test('adds 5 + 7 to equal 12', () => {
  expect(add(5, 7)).toBe(12);
});

test('subtracts 5 - 2 to equal 3', () => {
  expect(subtract(5, 2)).toBe(3);
});

test('multiplies 3 * 4 to equal 12', () => {
  expect(multiply(3, 4)).toBe(12);
});

test('divides 10 / 2 to equal 5', () => {
  expect(divide(10, 2)).toBe(5);
});

console.log('\n🎉 All tests passed!\n');
EOF

# Create GitHub Actions workflow
mkdir -p .github/workflows
cat > .github/workflows/test.yml <<'EOF'
name: Test Calculator

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
    
    - name: Run tests
      run: npm test
      
    - name: Test results
      if: always()
      run: |
        echo "Test run completed"
        if [ $? -eq 0 ]; then
          echo "✅ Tests passed"
        else
          echo "❌ Tests failed - NecroPipeline should resurrect this!"
        fi
EOF

# Create README
cat > README.md <<'EOF'
# NecroPipeline Test Repository 🎃

This repository contains a **deliberate bug** to test the NecroPipeline AI-powered CI/CD resurrection system.

## 🐛 The Bug

The `add()` function in `calculator.js` has a bug:

```javascript
function add(a, b) {
  return a + b - 1; // ❌ BUG: Subtracting 1!
}
```

This causes the test to fail:
```javascript
expect(add(1, 2)).toBe(3); // Expects 3, gets 2
```

## 🤖 NecroPipeline Should:

1. ✅ Detect the failing GitHub Actions workflow
2. ✅ Parse the test failure logs
3. ✅ Generate an AI-powered fix using Gemini
4. ✅ Create a Pull Request with the fix

## 📊 Expected Fix

```javascript
function add(a, b) {
  return a + b; // ✅ Fixed!
}
```

## 🔮 Watch the Magic

Once NecroPipeline is running and webhooks are configured, pushing code will trigger:

1. GitHub Actions runs tests → ❌ FAIL
2. Webhook sent to NecroPipeline
3. AI analyzes failure
4. PR created with fix
5. Merge PR → ✅ PASS

**The necromancer resurrects dead pipelines!** 👻✨
EOF

echo "✅ Project files created"
echo ""

# Create initial commit
git add .
git commit -m "Initial commit with calculator bug for NecroPipeline testing"

echo "📤 Creating GitHub repository..."

# Create repository on GitHub
RESPONSE=$(curl -s -X POST \
  -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github.v3+json" \
  https://api.github.com/user/repos \
  -d "{\"name\":\"$REPO_NAME\",\"description\":\"Test repository for NecroPipeline AI-powered CI/CD resurrection\",\"private\":false,\"auto_init\":false}")

if echo "$RESPONSE" | grep -q '"id"'; then
  echo "✅ Repository created: https://github.com/$GITHUB_USER/$REPO_NAME"
else
  if echo "$RESPONSE" | grep -q "already exists"; then
    echo "⚠️  Repository already exists, using existing repo"
  else
    echo "❌ Error creating repository:"
    echo "$RESPONSE" | jq -r '.message // .'
    exit 1
  fi
fi

echo ""
echo "📤 Pushing code to GitHub..."

# Add remote and push
git remote add origin "https://$GITHUB_TOKEN@github.com/$GITHUB_USER/$REPO_NAME.git"
git branch -M main
git push -u origin main --force

echo ""
echo "✅ Test repository created successfully!"
echo ""
echo "📍 Repository: https://github.com/$GITHUB_USER/$REPO_NAME"
echo "📍 Actions: https://github.com/$GITHUB_USER/$REPO_NAME/actions"
echo ""
echo "🔔 Next steps:"
echo "   1. Set up ngrok tunnel: ngrok http 3000"
echo "   2. Configure webhook in GitHub repository settings"
echo "   3. Start NecroPipeline: npm run dev"
echo "   4. Watch the magic happen! ✨"
echo ""
