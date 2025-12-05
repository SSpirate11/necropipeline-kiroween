/**
 * OpenAI Service Implementation
 * Uses GPT-4 for AI-powered fix generation
 */

import OpenAI from 'openai';
import type { ParsedFailure } from '../types/index.js';
import type { AIService, AIFixResponse } from './types.js';

export class OpenAIService implements AIService {
  private client: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(config: {
    apiKey: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
  }) {
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.model = config.model || 'gpt-4-turbo-preview';
    this.temperature = config.temperature ?? 0.2;
    this.maxTokens = config.maxTokens || 2000;
  }

  getProvider(): string {
    return 'OpenAI';
  }

  async generateFix(
    failure: ParsedFailure,
    repositoryContext: string
  ): Promise<AIFixResponse> {
    const prompt = this.buildPrompt(failure, repositoryContext);

    try {
      console.log(`🤖 Using OpenAI (${this.model}) to generate fix...`);
      
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(),
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from OpenAI');
      }

      return this.parseResponse(content);
    } catch (error: any) {
      console.error('❌ OpenAI API error:', error.message);
      throw new Error(`OpenAI generation failed: ${error.message}`);
    }
  }

  private getSystemPrompt(): string {
    return `You are a precise code debugger that fixes specific CI/CD failures with MINIMAL changes.

Your role:
1. Analyze the specific error reported
2. Identify the exact root cause
3. Generate the SMALLEST fix that resolves only that error

OUTPUT FORMAT (valid JSON only):
{
  "patches": [
    {
      "path": "relative/path/to/file",
      "oldContent": "COMPLETE ORIGINAL FILE (every single line)",
      "newContent": "COMPLETE FIXED FILE (with minimal changes)",
      "diffPreview": "description of minimal change made"
    }
  ],
  "explanation": "what you fixed and why",
  "reasoning": "analysis of root cause"
}

CRITICAL RULES - FOLLOW EXACTLY:
1. **MINIMAL CHANGES ONLY**: Only modify what's needed to fix the specific error
2. **PRESERVE EVERYTHING**: Keep all existing code structure, comments, imports, exports
3. **FULL FILE CONTENT**: Both oldContent and newContent must be COMPLETE files (all lines)
4. **NO CREATIVITY**: Don't add new functions, don't refactor, don't "improve" code
5. **EXACT PRESERVATION**: 
   - Keep all module.exports/imports exactly as they are
   - Keep all function signatures unchanged  
   - Keep all comments (even "TODO" or "BUG" comments)
   - Keep all error handling code
   - Keep all existing functions and variables
6. **FIX SPECIFIC ERRORS**:
   - For LINT errors: Only fix the specific lint violations (add semicolons, fix quotes, remove unused vars)
   - For TEST failures: Fix the test assertion values, NOT the implementation
   - For SYNTAX errors: Fix only the syntax mistake (add missing bracket, fix typo)
   - For DEPENDENCY errors: Add missing package to package.json without changing anything else
7. **NO PLACEHOLDERS**: Never use "...rest of code..." or "...existing code..." - write every line
8. **PURE JSON**: No markdown formatting, no code blocks, just valid JSON

Example of CORRECT minimal fix for missing semicolons:
- OLD: "return a + b"
- NEW: "return a + b;"
- Everything else stays IDENTICAL

DO NOT wrap output in markdown code blocks - return pure JSON only.`;
  }

  private buildPrompt(failure: ParsedFailure, context: string): string {
    const files = failure.affectedFiles
      .map(f => `  - ${f.path}${f.lineNumber ? ` (line ${f.lineNumber})` : ''}`)
      .join('\n');

    return `🎃 PIPELINE RESURRECTION REQUEST 🎃

A CI/CD pipeline has fallen into darkness. Use your necromantic powers to analyze and fix it!

Failure Type: ${failure.failureType}
Error Message: ${failure.errorMessage}

${failure.stackTrace ? `Stack Trace from the Void:\n${failure.stackTrace}\n` : ''}

Files Touched by the Curse:
${files || '  (none identified by the spirits)'}

Context from the Dark Logs:
${failure.context || 'The spirits are silent...'}

Repository Secrets Revealed:
${context || 'The ancient scrolls are blank...'}

Summon your fix! Return ONLY valid JSON with patches to resurrect this pipeline.`;
  }

  private parseResponse(content: string): AIFixResponse {
    try {
      // Clean up potential markdown
      let jsonContent = content.trim();
      if (jsonContent.startsWith('```')) {
        jsonContent = jsonContent
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim();
      }

      const parsed = JSON.parse(jsonContent);

      if (!parsed.patches) {
        console.warn('⚠️  AI response missing patches, using empty array');
        parsed.patches = [];
      }

      if (!Array.isArray(parsed.patches)) {
        console.warn('⚠️  AI patches not an array, converting');
        parsed.patches = [];
      }

      return {
        patches: parsed.patches || [],
        explanation: parsed.explanation || 'The spirits conjured a fix...',
        reasoning: parsed.reasoning,
      };
    } catch (error) {
      console.error('❌ Failed to parse OpenAI response:', error);
      console.error('Raw response:', content.substring(0, 500));
      
      // Return empty response instead of crashing
      return {
        patches: [],
        explanation: 'The necromantic energies failed to materialize a fix.',
        reasoning: `Parse error: ${error}`,
      };
    }
  }
}
