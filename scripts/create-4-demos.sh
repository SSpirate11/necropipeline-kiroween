#!/bin/bash

# Create 4 test repositories with different issues for NecroPipeline demo

GITHUB_USER="SSpirate11"
TOKEN="${GITHUB_TOKEN:-your_github_token_here}"

echo "🎃 Creating 4 demo repositories with different issues..."

# ============================================
# REPO 1: Simple Lint Errors (EASY FIX)
# ============================================
echo ""
echo "📝 Creating Repo 1: lint-demo (Simple Lint Errors)"

TEMP_DIR="/tmp/lint-demo"
rm -rf "$TEMP_DIR" && mkdir -p "$TEMP_DIR" && cd "$TEMP_DIR"
git init && git config user.name "SSpirate11" && git config user.email "sspirateop@gmail.com"

# Simple package.json
cat > package.json << 'EOF'
{
  "name": "lint-demo",
  "version": "1.0.0",
  "scripts": {
    "lint": "eslint *.js",
    "test": "echo 'No tests' && exit 0"
  },
  "devDependencies": {
    "eslint": "^8.56.0"
  }
}
EOF

# ESLint config
cat > .eslintrc.json << 'EOF'
{
  "env": { "node": true, "es2021": true },
  "extends": "eslint:recommended",
  "rules": {
    "semi": ["error", "always"],
    "quotes": ["error", "single"]
  }
}
EOF

# Simple file with ONLY lint errors (missing semicolons)
cat > utils.js << 'EOF'
function greet(name) {
  return "Hello, " + name
}

function farewell(name) {
  return "Goodbye, " + name
}

module.exports = { greet, farewell }
EOF

# GitHub Actions
mkdir -p .github/workflows
cat > .github/workflows/ci.yml << 'EOF'
name: CI
on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with: { node-version: '18' }
      - run: npm install
      - run: npm run lint
EOF

cat > README.md << 'EOF'
# Lint Demo
Simple linting errors - missing semicolons and wrong quotes.
Expected fix: Add semicolons and change double quotes to single quotes.
EOF

git add . && git commit -m "Lint errors: missing semicolons"
curl -s -X POST -H "Authorization: token $TOKEN" \
  https://api.github.com/user/repos \
  -d '{"name":"lint-demo","description":"Simple lint errors demo","private":false}' > /dev/null
git branch -M main
git remote add origin https://$TOKEN@github.com/$GITHUB_USER/lint-demo.git
git push -u origin main
echo "✅ Repo 1 created: https://github.com/$GITHUB_USER/lint-demo"

# ============================================
# REPO 2: Test Failures (MEDIUM FIX)
# ============================================
echo ""
echo "🧪 Creating Repo 2: test-demo (Test Failures)"

TEMP_DIR="/tmp/test-demo"
rm -rf "$TEMP_DIR" && mkdir -p "$TEMP_DIR" && cd "$TEMP_DIR"
git init && git config user.name "SSpirate11" && git config user.email "sspirateop@gmail.com"

cat > package.json << 'EOF'
{
  "name": "test-demo",
  "version": "1.0.0",
  "scripts": {
    "test": "jest"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
EOF

cat > jest.config.js << 'EOF'
module.exports = {
  testEnvironment: 'node'
};
EOF

# Simple math functions
cat > math.js << 'EOF'
function add(a, b) {
  return a + b;
}

function multiply(a, b) {
  return a * b;
}

module.exports = { add, multiply };
EOF

# Tests with WRONG assertions
cat > math.test.js << 'EOF'
const { add, multiply } = require('./math');

test('adds 1 + 2 to equal 3', () => {
  expect(add(1, 2)).toBe(4); // WRONG! Should be 3
});

test('multiplies 2 * 3 to equal 6', () => {
  expect(multiply(2, 3)).toBe(5); // WRONG! Should be 6
});
EOF

mkdir -p .github/workflows
cat > .github/workflows/ci.yml << 'EOF'
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with: { node-version: '18' }
      - run: npm install
      - run: npm test
EOF

cat > README.md << 'EOF'
# Test Demo
Test failures with wrong assertions.
Expected fix: Change toBe(4) to toBe(3) and toBe(5) to toBe(6).
EOF

git add . && git commit -m "Test failures: wrong assertions"
curl -s -X POST -H "Authorization: token $TOKEN" \
  https://api.github.com/user/repos \
  -d '{"name":"test-demo","description":"Test failure demo","private":false}' > /dev/null
git branch -M main
git remote add origin https://$TOKEN@github.com/$GITHUB_USER/test-demo.git
git push -u origin main
echo "✅ Repo 2 created: https://github.com/$GITHUB_USER/test-demo"

# ============================================
# REPO 3: Syntax Error (EASY FIX)
# ============================================
echo ""
echo "⚠️  Creating Repo 3: syntax-demo (Syntax Error)"

TEMP_DIR="/tmp/syntax-demo"
rm -rf "$TEMP_DIR" && mkdir -p "$TEMP_DIR" && cd "$TEMP_DIR"
git init && git config user.name "SSpirate11" && git config user.email "sspirateop@gmail.com"

cat > package.json << 'EOF'
{
  "name": "syntax-demo",
  "version": "1.0.0",
  "scripts": {
    "test": "node index.js"
  }
}
EOF

# File with MISSING CLOSING BRACE
cat > index.js << 'EOF'
function sayHello(name) {
  const message = 'Hello, ' + name;
  console.log(message);
  
  if (name === 'World') {
    console.log('Welcome!');
  // MISSING: }
  
  return message;
}

sayHello('World');
EOF

mkdir -p .github/workflows
cat > .github/workflows/ci.yml << 'EOF'
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with: { node-version: '18' }
      - run: npm test
EOF

cat > README.md << 'EOF'
# Syntax Demo
Missing closing brace in if statement.
Expected fix: Add closing } after console.log('Welcome!');
EOF

git add . && git commit -m "Syntax error: missing closing brace"
curl -s -X POST -H "Authorization: token $TOKEN" \
  https://api.github.com/user/repos \
  -d '{"name":"syntax-demo","description":"Syntax error demo","private":false}' > /dev/null
git branch -M main
git remote add origin https://$TOKEN@github.com/$GITHUB_USER/syntax-demo.git
git push -u origin main
echo "✅ Repo 3 created: https://github.com/$GITHUB_USER/syntax-demo"

# ============================================
# REPO 4: Super Simple (GUARANTEED SUCCESS)
# ============================================
echo ""
echo "✨ Creating Repo 4: simple-demo (Super Simple)"

TEMP_DIR="/tmp/simple-demo"
rm -rf "$TEMP_DIR" && mkdir -p "$TEMP_DIR" && cd "$TEMP_DIR"
git init && git config user.name "SSpirate11" && git config user.email "sspirateop@gmail.com"

cat > package.json << 'EOF'
{
  "name": "simple-demo",
  "version": "1.0.0",
  "scripts": {
    "lint": "eslint *.js"
  },
  "devDependencies": {
    "eslint": "^8.56.0"
  }
}
EOF

cat > .eslintrc.json << 'EOF'
{
  "env": { "node": true },
  "extends": "eslint:recommended",
  "rules": {
    "semi": ["error", "always"]
  }
}
EOF

# ONLY ONE missing semicolon
cat > app.js << 'EOF'
console.log('Hello, World!')
EOF

mkdir -p .github/workflows
cat > .github/workflows/ci.yml << 'EOF'
name: CI
on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with: { node-version: '18' }
      - run: npm install
      - run: npm run lint
EOF

cat > README.md << 'EOF'
# Simple Demo
ONE missing semicolon - easiest possible fix.
Expected fix: Add semicolon after console.log statement.
EOF

git add . && git commit -m "One missing semicolon"
curl -s -X POST -H "Authorization: token $TOKEN" \
  https://api.github.com/user/repos \
  -d '{"name":"simple-demo","description":"Super simple demo","private":false}' > /dev/null
git branch -M main
git remote add origin https://$TOKEN@github.com/$GITHUB_USER/simple-demo.git
git push -u origin main
echo "✅ Repo 4 created: https://github.com/$GITHUB_USER/simple-demo"

# ============================================
# Summary
# ============================================
echo ""
echo "═══════════════════════════════════════════════════════"
echo "✅ All 4 Demo Repositories Created!"
echo "═══════════════════════════════════════════════════════"
echo ""
echo "📊 Repositories:"
echo "  1. lint-demo    - Missing semicolons & wrong quotes"
echo "  2. test-demo    - Wrong test assertions"
echo "  3. syntax-demo  - Missing closing brace"
echo "  4. simple-demo  - One missing semicolon"
echo ""
echo "🔧 Update .env file with:"
echo "   MONITORED_REPOSITORIES=SSpirate11/lint-demo,SSpirate11/test-demo,SSpirate11/syntax-demo,SSpirate11/simple-demo"
echo ""
echo "🚀 Start NecroPipeline and watch it fix all 4 repos!"
echo ""
