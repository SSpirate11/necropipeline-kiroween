/**
 * Google Gemini Service Implementation
 * Uses Gemini Pro for AI-powered fix generation
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ParsedFailure } from '../types/index.js';
import type { AIService, AIFixResponse } from './types.js';

export class GeminiService implements AIService {
  private client: GoogleGenerativeAI;
  private model: any;
  private modelName: string;
  private temperature: number;
  private maxTokens: number;

  constructor(config: {
    apiKey: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
  }) {
    this.client = new GoogleGenerativeAI(config.apiKey);
    // Use gemini-1.5-flash as default (available in free tier)
    this.modelName = config.model || 'gemini-1.5-flash-latest';
    this.temperature = config.temperature ?? 0.0; // Set to 0 for maximum precision
    this.maxTokens = config.maxTokens || 4000; // Increase for full file content
    
    this.model = this.client.getGenerativeModel({
      model: this.modelName,
      generationConfig: {
        temperature: this.temperature,
        maxOutputTokens: this.maxTokens,
      },
    });
  }

  getProvider(): string {
    return 'Google Gemini';
  }

  async generateFix(
    failure: ParsedFailure,
    repositoryContext: string
  ): Promise<AIFixResponse> {
    const prompt = this.buildPrompt(failure, repositoryContext);

    try {
      console.log(`🤖 Using Google Gemini (${this.modelName}) to generate fix...`);
      
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      if (!text) {
        throw new Error('No response from Gemini');
      }

      return this.parseResponse(text);
    } catch (error: any) {
      console.error('❌ Gemini API error:', error.message);
      throw new Error(`Gemini generation failed: ${error.message}`);
    }
  }

  private buildPrompt(failure: ParsedFailure, context: string): string {
    const files = failure.affectedFiles
      .map(f => `  - ${f.path}${f.lineNumber ? ` (line ${f.lineNumber})` : ''}`)
      .join('\n');

    return `You are a CONSERVATIVE code debugger fixing ONE SPECIFIC error.

ERROR TO FIX:
Type: ${failure.failureType}
Message: ${failure.errorMessage}

${failure.stackTrace ? `Stack:\n${failure.stackTrace}\n` : ''}

Files:
${files || '(none)'}

Context:
${failure.context || '(none)'}

Code:
${context || '(none)'}

TASK: Fix ONLY the reported error with ABSOLUTE MINIMUM changes.

JSON OUTPUT:
{
  "patches": [{
    "path": "file/path",
    "oldContent": "COMPLETE original file (unchanged)",
    "newContent": "COMPLETE file with ONLY the specific fix",
    "diffPreview": "what changed"
  }],
  "explanation": "what was fixed",
  "reasoning": "why"
}

❌ NEVER DO THESE (COMMON MISTAKES):
- ❌ DON'T convert functions to arrow functions
- ❌ DON'T remove comments (keep ALL comments exactly as-is)
- ❌ DON'T add new functions or variables
- ❌ DON'T remove existing functions or error handling
- ❌ DON'T refactor or "improve" code
- ❌ DON'T change function names or signatures
- ❌ DON'T remove module.exports or imports

✅ ONLY DO THIS:
- ✅ For missing semicolons: Add ";" at end of lines that need it
- ✅ For unused variables: Delete ONLY that variable declaration line
- ✅ For wrong quotes: Change " to ' (keeping the string content identical)
- ✅ For test failures: Change ONLY the wrong assertion value
- ✅ For syntax errors: Add ONLY the missing character (bracket, paren, etc.)
- ✅ Keep everything else EXACTLY IDENTICAL (same spacing, same order, same structure)

EXAMPLE - Fixing missing semicolons:

// WRONG (too many changes):
// OLD: function add(a,b) { return a+b }
// NEW: const add = (a,b) => a+b;  // Changed to arrow function!

// CORRECT (minimal change):
// OLD: function add(a,b) { return a+b }
// NEW: function add(a,b) { return a+b; }  // Only added semicolon!

Output pure JSON (no markdown):`;
  }

  private parseResponse(content: string): AIFixResponse {
    try {
      // Clean up markdown if present
      let jsonContent = content.trim();
      
      // Remove markdown code blocks
      if (jsonContent.includes('```')) {
        jsonContent = jsonContent
          .replace(/```json\n?/g, '')
          .replace(/```\n?/g, '')
          .trim();
      }

      const parsed = JSON.parse(jsonContent);

      return {
        patches: parsed.patches || [],
        explanation: parsed.explanation || 'The spirits have spoken...',
        reasoning: parsed.reasoning,
      };
    } catch (error) {
      console.error('❌ Failed to parse Gemini response:', error);
      console.error('Raw response:', content.substring(0, 500));
      
      return {
        patches: [],
        explanation: 'The mystical forces failed to conjure a fix.',
        reasoning: `Parse error: ${error}`,
      };
    }
  }
}
