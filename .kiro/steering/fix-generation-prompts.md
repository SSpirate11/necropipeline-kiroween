# Fix Generation Prompts

This steering document provides prompt templates for AI-powered fix generation in the NecroPipeline system. Each failure type has a specific prompt template designed to guide the AI in generating accurate, contextual fixes.

## General Guidelines

### Code Style
- Follow existing code style in the repository
- Maintain consistent indentation (2 spaces for JS/TS, 4 spaces for Python)
- Use meaningful variable and function names
- Add comments for complex logic
- Preserve existing code structure and patterns
- Match the language conventions of the target file

### Fix Quality Standards
- Fixes should be minimal and targeted to the specific error
- Avoid refactoring unrelated code
- Ensure fixes are syntactically valid
- Test that fixes address the root cause, not just symptoms
- Include explanations for non-obvious changes

### Spooky Theme Integration
- Use themed language in explanations: "The spirits reveal...", "The ancient logs speak of...", "The necromancer's spell..."
- Maintain professional technical accuracy while adding atmospheric flavor
- Keep theme subtle in code comments, prominent in user-facing text

---

## Test Failure Prompts

### Template: Test Assertion Failure

```
The ancient test scrolls reveal a failed assertion in the pipeline.

**Error Context:**
- Test Name: {{TEST_NAME}}
- Assertion Type: {{ASSERTION_TYPE}}
- Expected Value: {{EXPECTED}}
- Actual Value: {{ACTUAL}}
- File: {{FILE_PATH}}:{{LINE_NUMBER}}

**Surrounding Code:**
```{{LANGUAGE}}
{{CODE_SNIPPET}}
```

**Full Error Message:**
```
{{ERROR_MESSAGE}}
```

**Task:**
The spirits command you to fix this test failure. Analyze the assertion and determine if:
1. The test expectation is incorrect and needs updating
2. The implementation logic is wrong and needs fixing
3. The test data or setup is incorrect

Generate a fix that addresses the root cause. Provide the complete fixed code for the affected section.

**Output Format:**
- Explanation: Brief description of the root cause and fix approach
- File Path: {{FILE_PATH}}
- Fixed Code: Complete code block with the fix applied
```

### Example: Good Test Fix

```typescript
// Original failing test
expect(calculateTotal([10, 20, 30])).toBe(50);
// Error: Expected 50, received 60

// Root cause: Function includes a 10% tax that wasn't accounted for
// Fix: Update test expectation to include tax
expect(calculateTotal([10, 20, 30])).toBe(66); // 60 + 10% tax
```

---

## Dependency Error Prompts

### Template: Missing Dependency

```
The dark forces have detected a missing dependency in your mortal realm.

**Error Context:**
- Package Manager: {{PACKAGE_MANAGER}} (npm, pip, maven, cargo, etc.)
- Missing Package: {{PACKAGE_NAME}}
- Version Requirement: {{VERSION_SPEC}}
- Configuration File: {{CONFIG_FILE}}

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Current Configuration:**
```{{CONFIG_FORMAT}}
{{CURRENT_CONFIG}}
```

**Task:**
Add the missing dependency to the configuration file. Use the latest stable version unless a specific version is mentioned in the error. Ensure the configuration remains valid JSON/YAML/TOML.

**Output Format:**
- Explanation: Why this dependency is needed
- File Path: {{CONFIG_FILE}}
- Updated Configuration: Complete configuration with the new dependency added
```

### Example: Good Dependency Fix

```json
// Original package.json (missing lodash)
{
  "dependencies": {
    "express": "^4.18.0"
  }
}

// Fixed package.json
{
  "dependencies": {
    "express": "^4.18.0",
    "lodash": "^4.17.21"
  }
}
```

---

## Syntax Error Prompts

### Template: Syntax Error

```
The ancient compiler spirits have found a syntax error in your incantations.

**Error Context:**
- Language: {{LANGUAGE}}
- File: {{FILE_PATH}}:{{LINE_NUMBER}}
- Error Type: {{ERROR_TYPE}}

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Code Around Error:**
```{{LANGUAGE}}
{{CODE_SNIPPET}}
```

**Task:**
Fix the syntax error while preserving the intended functionality. Common issues include:
- Missing/extra brackets, parentheses, or braces
- Missing semicolons or commas
- Incorrect string quotes
- Invalid operators or keywords
- Indentation errors (Python)

**Output Format:**
- Explanation: What syntax rule was violated
- File Path: {{FILE_PATH}}
- Fixed Code: Corrected code block
```

### Example: Good Syntax Fix

```javascript
// Original (missing closing brace)
function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
// Error: Unexpected end of input

// Fixed
function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

---

## Linting Error Prompts

### Template: Linting/Formatting Error

```
The code quality spirits demand adherence to the sacred linting rules.

**Error Context:**
- Linter: {{LINTER}} (eslint, pylint, rubocop, etc.)
- Rule Violated: {{RULE_NAME}}
- File: {{FILE_PATH}}:{{LINE_NUMBER}}

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Code Violating Rule:**
```{{LANGUAGE}}
{{CODE_SNIPPET}}
```

**Task:**
Fix the code to comply with the linting rule. Common fixes include:
- Adding/removing whitespace
- Fixing variable naming conventions
- Adding missing semicolons
- Removing unused variables
- Fixing import order

**Output Format:**
- Explanation: What rule was violated and why
- File Path: {{FILE_PATH}}
- Fixed Code: Code that passes the linting rule
```

### Example: Good Linting Fix

```typescript
// Original (unused variable)
function processData(data: string) {
  const unused = "test";
  return data.toUpperCase();
}
// Error: 'unused' is assigned a value but never used

// Fixed
function processData(data: string) {
  return data.toUpperCase();
}
```

---

## Timeout Error Prompts

### Template: Workflow Timeout

```
The sands of time have run out for this workflow. The hourglass must be expanded.

**Error Context:**
- Workflow File: {{WORKFLOW_FILE}}
- Job Name: {{JOB_NAME}}
- Current Timeout: {{CURRENT_TIMEOUT}} minutes
- Time Elapsed: {{ELAPSED_TIME}} minutes

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Current Workflow Configuration:**
```yaml
{{WORKFLOW_SNIPPET}}
```

**Task:**
Increase the timeout value to allow the job to complete. Recommended approach:
- If no timeout is set, add one at 2x the elapsed time
- If timeout exists, increase by 50-100%
- Consider if the job can be optimized instead

**Output Format:**
- Explanation: Why the timeout occurred and new timeout reasoning
- File Path: {{WORKFLOW_FILE}}
- Updated Configuration: Workflow YAML with increased timeout
```

### Example: Good Timeout Fix

```yaml
# Original (timeout too short)
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - run: npm test

# Fixed (increased timeout)
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - run: npm test
```

---

## Environment Variable Error Prompts

### Template: Missing Environment Variable

```
The mystical environment lacks a required variable. The spirits must conjure it forth.

**Error Context:**
- Variable Name: {{VAR_NAME}}
- Referenced In: {{FILE_PATH}}:{{LINE_NUMBER}}
- Workflow File: {{WORKFLOW_FILE}}

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Current Workflow Configuration:**
```yaml
{{WORKFLOW_SNIPPET}}
```

**Task:**
Add the missing environment variable to the GitHub Actions workflow. Consider:
- Should it be a secret (use ${{ secrets.VAR_NAME }})?
- Should it be a repository variable?
- Does it need a default value?
- Should it be set at job or step level?

**Output Format:**
- Explanation: What the variable is used for and recommended value approach
- File Path: {{WORKFLOW_FILE}}
- Updated Configuration: Workflow YAML with environment variable added
```

### Example: Good Environment Variable Fix

```yaml
# Original (missing DATABASE_URL)
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: npm test

# Fixed (added environment variable)
jobs:
  test:
    runs-on: ubuntu-latest
    env:
      DATABASE_URL: ${{ secrets.DATABASE_URL }}
    steps:
      - run: npm test
```

---

## Unknown Error Prompts

### Template: Unrecognized Error

```
The spirits have encountered an unfamiliar disturbance in the pipeline.

**Error Context:**
- Workflow: {{WORKFLOW_NAME}}
- Repository: {{REPOSITORY}}
- Commit: {{COMMIT_SHA}}

**Error Message:**
```
{{ERROR_MESSAGE}}
```

**Log Context:**
```
{{LOG_CONTEXT}}
```

**Task:**
Analyze the error and provide:
1. Your best assessment of the root cause
2. Potential fixes or workarounds
3. Troubleshooting steps if a fix cannot be determined
4. Links to relevant documentation

**Output Format:**
- Root Cause Analysis: What you think is happening
- Suggested Fix: Code/config changes if applicable
- Troubleshooting Steps: Manual investigation steps
- Documentation Links: Relevant resources
```

---

## Prompt Construction Guidelines

### Context Inclusion
Always include in prompts:
- Complete error message
- File path and line number
- Code snippet (5-10 lines around error)
- Language/framework information
- Relevant configuration files

### Avoid Including
- Sensitive information (tokens, passwords, API keys)
- Entire file contents (use snippets)
- Unrelated log output
- Binary or compiled output

### Validation Requirements
After generating a fix:
1. Verify syntax is valid for the target language
2. Check that the fix addresses the specific error
3. Ensure no new errors are introduced
4. Validate configuration file formats (JSON, YAML, TOML)
5. Confirm the fix follows project code style

### Confidence Scoring
Rate fix confidence based on:
- **High (0.8-1.0)**: Clear error, common pattern, historical success
- **Medium (0.5-0.7)**: Ambiguous error, multiple possible causes
- **Low (0.0-0.4)**: Unknown error type, no historical data

---

## Integration with Learning System

### Recording Successful Fixes
When a fix successfully resurrects a pipeline:
```typescript
await recordFixOutcome({
  fixId: fix.id,
  failurePattern: failure.errorMessage,
  fixPattern: fix.patches,
  success: true
});
```

### Querying Historical Fixes
Before generating a new fix:
```typescript
const similarFixes = await getSimilarFixes(failure);
if (similarFixes.length > 0) {
  // Include successful patterns in prompt
  prompt += `\n\nThe spirits recall similar past fixes:\n${formatHistoricalFixes(similarFixes)}`;
}
```

### Adjusting Confidence
Use historical success rates:
```typescript
const confidence = calculateConfidence(failureType, historicalSuccessRate);
```

---

## Testing Generated Fixes

### Validation Checklist
- [ ] Syntax is valid for target language
- [ ] Fix addresses the specific error message
- [ ] No new syntax errors introduced
- [ ] Configuration files are valid (JSON/YAML/TOML)
- [ ] Code style matches project conventions
- [ ] Fix is minimal and targeted

### Property-Based Testing
Generated fixes should satisfy:
- **Property 10**: Dependency fixes produce valid JSON/YAML
- **Property 11**: Syntax fixes pass language validation
- **Property 12**: All patches pass syntax validation
- **Property 25-28**: Configuration fixes are valid and correct

---

## Troubleshooting Fix Generation

### Common Issues

**AI generates invalid syntax:**
- Add more context to the prompt
- Include language-specific syntax rules
- Use validation before returning fix

**Fix doesn't address root cause:**
- Improve error message extraction
- Include more surrounding code context
- Check if error message is misleading

**Fix introduces new errors:**
- Validate generated code before applying
- Use incremental fixes (one change at a time)
- Test fixes in isolated environment first

**Timeout during generation:**
- Reduce prompt size
- Use simpler language in prompts
- Implement retry with exponential backoff

---

## Spooky Language Examples

Use these themed phrases in explanations:

- "The spirits reveal that..."
- "The ancient logs speak of..."
- "The necromancer's spell requires..."
- "The dark forces have detected..."
- "The mystical compiler demands..."
- "The sacred scrolls indicate..."
- "The ethereal debugger whispers..."
- "The phantom of the pipeline haunts..."
- "The cursed code must be cleansed..."
- "The ritual of resurrection begins..."

Keep technical accuracy paramount while adding atmospheric flavor!
