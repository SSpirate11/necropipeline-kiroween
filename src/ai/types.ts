/**
 * AI Service Types
 * Common interfaces for all AI providers
 */

import type { ParsedFailure, FilePatch } from '../types/index.js';

/**
 * Base interface for all AI services
 */
export interface AIService {
  /**
   * Generate a fix for a failure using AI
   */
  generateFix(
    failure: ParsedFailure,
    repositoryContext: string
  ): Promise<AIFixResponse>;

  /**
   * Get the provider name
   */
  getProvider(): string;
}

/**
 * Response from AI fix generation
 */
export interface AIFixResponse {
  patches: FilePatch[];
  explanation: string;
  reasoning?: string;
}

/**
 * Configuration for AI services
 */
export interface AIConfig {
  provider: 'openai' | 'gemini' | 'none';
  
  // OpenAI config
  openaiApiKey?: string;
  openaiModel?: string;
  
  // Gemini config
  geminiApiKey?: string;
  geminiModel?: string;
  
  // Common config
  temperature?: number;
  maxTokens?: number;
}
