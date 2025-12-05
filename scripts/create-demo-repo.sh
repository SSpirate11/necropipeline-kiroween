#!/bin/bash

# Create a comprehensive test repository for NecroPipeline demo

REPO_NAME="necropipeline-demo"
GITHUB_USER="SSpirate11"

echo "🎃 Creating comprehensive demo repository: $REPO_NAME"

# Create temp directory
TEMP_DIR="/tmp/$REPO_NAME"
rm -rf "$TEMP_DIR"
mkdir -p "$TEMP_DIR"
cd "$TEMP_DIR"

# Initialize git repo
git init
git config user.name "SSpirate11"
git config user.email "sspirateop@gmail.com"

# Create package.json with all dependencies
cat > package.json << 'EOF'
{
  "name": "necropipeline-demo",
  "version": "1.0.0",
  "description": "Demo repository with various intentional bugs for NecroPipeline testing",
  "main": "index.js",
  "scripts": {
    "test": "jest",
    "lint": "eslint src/**/*.js"
  },
  "keywords": ["demo", "testing", "necropipeline"],
  "author": "SSpirate11",
  "license": "MIT",
  "devDependencies": {
    "jest": "^29.7.0",
    "eslint": "^8.56.0"
  }
}
EOF

# Create .eslintrc.json with strict rules
cat > .eslintrc.json << 'EOF'
{
  "env": {
    "node": true,
    "es2021": true,
    "jest": true
  },
  "extends": "eslint:recommended",
  "parserOptions": {
    "ecmaVersion": 12
  },
  "rules": {
    "semi": ["error", "always"],
    "quotes": ["error", "single"],
    "no-unused-vars": "error",
    "no-console": "warn",
    "indent": ["error", 2],
    "comma-dangle": ["error", "never"]
  }
}
EOF

# Create jest.config.js
cat > jest.config.js << 'EOF'
module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js'
  ],
  testMatch: [
    '**/__tests__/**/*.test.js'
  ]
};
EOF

# Create README
cat > README.md << 'EOF'
# NecroPipeline Demo Repository 🎃

This repository contains intentional bugs for testing the NecroPipeline auto-fix system.

## Intentional Issues

1. **Lint Errors** - Missing semicolons, unused variables, wrong quotes
2. **Test Failures** - Incorrect assertions, wrong expected values
3. **Syntax Errors** - Missing brackets, typos
4. **Import Issues** - Missing module imports

## Running Tests

```bash
npm install
npm test
npm run lint
```

All tests and lints are EXPECTED to fail - this is for demonstration purposes!
EOF

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
coverage/
.env
*.log
EOF

# Create src directory
mkdir -p src

# 1. Create file with LINT ERRORS (missing semicolons, unused vars)
cat > src/math-utils.js << 'EOF'
// INTENTIONAL LINT ERRORS:
// - Missing semicolons
// - Unused variables
// - Wrong quotes

function add(a, b) {
  const result = a + b
  const unusedVar = 42  // Unused variable
  return result
}

function subtract(a, b) {
  return a - b  // Missing semicolon
}

function multiply(a, b) {
  const temp = "temporary"  // Double quotes instead of single
  return a * b
}

function divide(a, b) {
  if (b === 0) {
    throw new Error("Division by zero")  // Double quotes
  }
  return a / b  // Missing semicolon
}

module.exports = {
  add,
  subtract,
  multiply,
  divide
}  // Missing semicolon
EOF

# 2. Create file with TEST FAILURES (wrong assertions)
mkdir -p __tests__
cat > __tests__/math-utils.test.js << 'EOF'
const { add, subtract, multiply, divide } = require('../src/math-utils');

describe('Math Utils', () => {
  describe('add', () => {
    test('adds two positive numbers', () => {
      // INTENTIONAL BUG: Wrong expected value
      expect(add(2, 3)).toBe(6); // Should be 5
    });

    test('adds negative numbers', () => {
      expect(add(-1, -2)).toBe(-3); // This is correct
    });
  });

  describe('subtract', () => {
    test('subtracts two numbers', () => {
      // INTENTIONAL BUG: Wrong expected value
      expect(subtract(10, 5)).toBe(4); // Should be 5
    });
  });

  describe('multiply', () => {
    test('multiplies two positive numbers', () => {
      expect(multiply(3, 4)).toBe(12); // This is correct
    });

    test('multiplies by zero', () => {
      // INTENTIONAL BUG: Wrong expected value
      expect(multiply(5, 0)).toBe(5); // Should be 0
    });
  });

  describe('divide', () => {
    test('divides two numbers', () => {
      expect(divide(10, 2)).toBe(5); // This is correct
    });

    test('throws error on division by zero', () => {
      expect(() => divide(10, 0)).toThrow('Division by zero');
    });
  });
});
EOF

# 3. Create file with SYNTAX ERROR (missing bracket)
cat > src/string-utils.js << 'EOF'
// INTENTIONAL SYNTAX ERROR: Missing closing bracket

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function reverse(str) {
  return str.split('').reverse().join('');
}

function isPalindrome(str) {
  const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, '');
  return cleaned === reverse(cleaned);
}

// MISSING CLOSING BRACKET - This will cause syntax error
function countVowels(str) {
  const vowels = ['a', 'e', 'i', 'o', 'u'];
  let count = 0;
  
  for (let char of str.toLowerCase()) {
    if (vowels.includes(char)) {
      count++;
    }
  // MISSING: }
  
  return count;
}

module.exports = {
  capitalize,
  reverse,
  isPalindrome,
  countVowels
};
EOF

# 4. Create file with DEPENDENCY/IMPORT ERROR
cat > src/data-processor.js << 'EOF'
// INTENTIONAL BUG: Missing lodash dependency
// This will fail because lodash is not in package.json

const _ = require('lodash'); // This will cause error

function processData(data) {
  return _.map(data, item => ({
    ...item,
    processed: true
  }));
}

function filterData(data, condition) {
  return _.filter(data, condition);
}

function sortData(data, key) {
  return _.sortBy(data, key);
}

module.exports = {
  processData,
  filterData,
  sortData
};
EOF

cat > __tests__/data-processor.test.js << 'EOF'
const { processData, filterData, sortData } = require('../src/data-processor');

describe('Data Processor', () => {
  test('processes data correctly', () => {
    const data = [{ id: 1 }, { id: 2 }];
    const result = processData(data);
    expect(result).toEqual([
      { id: 1, processed: true },
      { id: 2, processed: true }
    ]);
  });

  test('filters data correctly', () => {
    const data = [{ id: 1, active: true }, { id: 2, active: false }];
    const result = filterData(data, item => item.active);
    expect(result).toHaveLength(1);
  });
});
EOF

# Create GitHub Actions workflow
mkdir -p .github/workflows
cat > .github/workflows/test.yml << 'EOF'
name: CI Tests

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
    
    - name: Install dependencies
      run: npm install
    
    - name: Run linter
      run: npm run lint
      continue-on-error: false
    
    - name: Run tests
      run: npm test
      continue-on-error: false
EOF

# Initial commit
git add .
git commit -m "Initial commit with intentional bugs for demo

This repository contains:
- Lint errors (missing semicolons, unused vars)
- Test failures (wrong assertions)
- Syntax errors (missing brackets)
- Dependency errors (missing lodash)

Perfect for testing NecroPipeline's auto-fix capabilities!"

# Create GitHub repository
echo "📡 Creating GitHub repository..."
gh repo create "$GITHUB_USER/$REPO_NAME" --public --source=. --remote=origin --push

echo ""
echo "✅ Repository created successfully!"
echo ""
echo "🎃 Demo Repository: https://github.com/$GITHUB_USER/$REPO_NAME"
echo ""
echo "📊 Issues to expect:"
echo "  1. ❌ Lint errors (6-8 issues)"
echo "  2. ❌ Test failures (3 failed tests)"
echo "  3. ❌ Syntax error (missing bracket)"
echo "  4. ❌ Missing dependency (lodash)"
echo ""
echo "🔧 Update your .env to monitor this repo:"
echo "   MONITORED_REPOSITORIES=$GITHUB_USER/$REPO_NAME"
echo ""
echo "🚀 The CI will fail, triggering NecroPipeline to create fixes!"
