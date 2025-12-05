/**
 * AI Service Factory
 * Creates the appropriate AI service based on configuration
 */

import { OpenAIService } from './openai-service.js';
import { GeminiService } from './gemini-service.js';
import type { AIService, AIConfig } from './types.js';

/**
 * Create AI service based on configuration
 */
export function createAIService(config: AIConfig): AIService | null {
  const provider = config.provider?.toLowerCase();

  switch (provider) {
    case 'openai':
      if (!config.openaiApiKey) {
        console.error('❌ OpenAI selected but OPENAI_API_KEY not provided');
        return null;
      }
      console.log('🤖 Initializing OpenAI service...');
      return new OpenAIService({
        apiKey: config.openaiApiKey,
        model: config.openaiModel || 'gpt-4-turbo-preview',
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    case 'gemini':
      if (!config.geminiApiKey) {
        console.error('❌ Gemini selected but GEMINI_API_KEY not provided');
        return null;
      }
      console.log('🤖 Initializing Google Gemini service...');
      return new GeminiService({
        apiKey: config.geminiApiKey,
        model: config.geminiModel || 'gemini-2.0-flash',
        temperature: config.temperature,
        maxTokens: config.maxTokens,
      });

    case 'none':
    case '':
    case undefined:
      console.log('ℹ️  No AI provider configured - using rule-based fixes only');
      return null;

    default:
      console.error(`❌ Unknown AI provider: ${provider}`);
      console.error('   Valid options: openai, gemini, none');
      return null;
  }
}

// Export types and services
export type { AIService, AIConfig, AIFixResponse } from './types.js';
export { OpenAIService } from './openai-service.js';
export { GeminiService } from './gemini-service.js';
