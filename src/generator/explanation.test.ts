/**
 * Tests for AI explanation generation
 * Requirements: 12.1, 12.2, 12.4, 12.5
 */

import { describe, it, expect } from 'vitest';
import {
  generateExplanation,
  generateFallbackSuggestions,
  detectRepeatedPattern,
  generatePreventiveMeasures
} from './explanation.js';
import type { ParsedFailure } from '../types/index.js';

describe('Explanation Generation', () => {
  describe('generateExplanation', () => {
    it('should generate explanation with spooky phrase for test failure', () => {
      const failure: ParsedFailure = {
        eventId: 'test-1',
        failureType: 'test_failure',
        errorMessage: 'Expected 5 to equal 10',
        affectedFiles: [{ path: 'test/example.test.ts', lineNumber: 42 }],
        context: 'Test suite failed'
      };

      const explanation = generateExplanation(failure);

      // Should contain a spooky phrase
      const spookyPhrases = [
        'spirits reveal',
        'ancient logs speak',
        'necromancer has divined',
        'depths of the error logs',
        'dark arts of debugging',
        'mystical forces',
        'veil of failed pipelines',
        'oracle of automation',
        'shadows of the stack trace',
        'ghosts of commits'
      ];

      const hasSpookyPhrase = spookyPhrases.some(phrase =>
        explanation.toLowerCase().includes(phrase.toLowerCase())
      );
      expect(hasSpookyPhrase).toBe(true);

      // Should mention test failure
      expect(explanation.toLowerCase()).toContain('test');
    });

    it('should generate explanation for dependency error', () => {
      const failure: ParsedFailure = {
        eventId: 'test-2',
        failureType: 'dependency_error',
        errorMessage: 'Cannot find module "express"',
        affectedFiles: [],
        context: 'npm install failed'
      };

      const explanation = generateExplanation(failure);

      expect(explanation).toBeTruthy();
      expect(explanation.toLowerCase()).toContain('dependency');
    });

    it('should generate explanation for syntax error with file location', () => {
      const failure: ParsedFailure = {
        eventId: 'test-3',
        failureType: 'syntax_error',
        errorMessage: 'Unexpected token }',
        affectedFiles: [{ path: 'src/index.ts', lineNumber: 15, snippet: 'function test() {}' }],
        context: 'TypeScript compilation failed'
      };

      const explanation = generateExplanation(failure);

      expect(explanation).toBeTruthy();
      expect(explanation).toContain('src/index.ts');
      expect(explanation).toContain('15');
    });

    it('should generate explanation for timeout', () => {
      const failure: ParsedFailure = {
        eventId: 'test-4',
        failureType: 'timeout',
        errorMessage: 'Job exceeded maximum execution time of 60 minutes',
        affectedFiles: [],
        context: 'Workflow timeout'
      };

      const explanation = generateExplanation(failure);

      expect(explanation).toBeTruthy();
      expect(explanation.toLowerCase()).toContain('time');
    });

    it('should generate explanation for environment variable error', () => {
      const failure: ParsedFailure = {
        eventId: 'test-5',
        failureType: 'env_variable_missing',
        errorMessage: 'Environment variable API_KEY is not defined',
        affectedFiles: [],
        context: 'Application startup failed'
      };

      const explanation = generateExplanation(failure);

      expect(explanation).toBeTruthy();
      expect(explanation.toLowerCase()).toContain('environment');
    });
  });

  describe('generateFallbackSuggestions', () => {
    it('should generate fallback suggestions with spooky phrase', () => {
      const failure: ParsedFailure = {
        eventId: 'test-6',
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        affectedFiles: [],
        context: 'Test suite failed'
      };

      const suggestions = generateFallbackSuggestions(failure);

      // Should contain spooky phrase
      expect(suggestions.toLowerCase()).toMatch(/spirits|ancient|necromancer|depths|dark arts/);

      // Should mention that automated fix failed
      expect(suggestions.toLowerCase()).toContain('automated fix');

      // Should contain numbered suggestions
      expect(suggestions).toMatch(/\d+\./);

      // Should contain documentation links
      expect(suggestions).toContain('📚');
      expect(suggestions).toContain('http');
    });

    it('should include relevant documentation links for dependency errors', () => {
      const failure: ParsedFailure = {
        eventId: 'test-7',
        failureType: 'dependency_error',
        errorMessage: 'Package not found',
        affectedFiles: [],
        context: 'npm install failed'
      };

      const suggestions = generateFallbackSuggestions(failure);

      expect(suggestions).toContain('http');
      expect(suggestions.toLowerCase()).toMatch(/npm|pip|package/);
    });

    it('should provide troubleshooting steps', () => {
      const failure: ParsedFailure = {
        eventId: 'test-8',
        failureType: 'syntax_error',
        errorMessage: 'Unexpected token',
        affectedFiles: [],
        context: 'Compilation failed'
      };

      const suggestions = generateFallbackSuggestions(failure);

      // Should have multiple suggestions
      const suggestionCount = (suggestions.match(/\d+\./g) || []).length;
      expect(suggestionCount).toBeGreaterThan(0);
    });
  });

  describe('detectRepeatedPattern', () => {
    it('should detect repeated failures with identical error messages', () => {
      const failure: ParsedFailure = {
        eventId: 'test-9',
        failureType: 'test_failure',
        errorMessage: 'Connection timeout',
        affectedFiles: [],
        context: 'Test failed'
      };

      const historicalFailures: ParsedFailure[] = [
        {
          eventId: 'hist-1',
          failureType: 'test_failure',
          errorMessage: 'Connection timeout',
          affectedFiles: [],
          context: 'Test failed'
        },
        {
          eventId: 'hist-2',
          failureType: 'test_failure',
          errorMessage: 'Connection timeout',
          affectedFiles: [],
          context: 'Test failed'
        }
      ];

      const isRepeated = detectRepeatedPattern(failure, historicalFailures);
      expect(isRepeated).toBe(true);
    });

    it('should not detect pattern with only one historical failure', () => {
      const failure: ParsedFailure = {
        eventId: 'test-10',
        failureType: 'test_failure',
        errorMessage: 'Connection timeout',
        affectedFiles: [],
        context: 'Test failed'
      };

      const historicalFailures: ParsedFailure[] = [
        {
          eventId: 'hist-1',
          failureType: 'test_failure',
          errorMessage: 'Connection timeout',
          affectedFiles: [],
          context: 'Test failed'
        }
      ];

      const isRepeated = detectRepeatedPattern(failure, historicalFailures);
      expect(isRepeated).toBe(false);
    });

    it('should not detect pattern with different error messages', () => {
      const failure: ParsedFailure = {
        eventId: 'test-11',
        failureType: 'test_failure',
        errorMessage: 'Connection timeout',
        affectedFiles: [],
        context: 'Test failed'
      };

      const historicalFailures: ParsedFailure[] = [
        {
          eventId: 'hist-1',
          failureType: 'test_failure',
          errorMessage: 'Different error',
          affectedFiles: [],
          context: 'Test failed'
        },
        {
          eventId: 'hist-2',
          failureType: 'test_failure',
          errorMessage: 'Another error',
          affectedFiles: [],
          context: 'Test failed'
        }
      ];

      const isRepeated = detectRepeatedPattern(failure, historicalFailures);
      expect(isRepeated).toBe(false);
    });
  });

  describe('generatePreventiveMeasures', () => {
    it('should generate preventive measures with spooky phrase', () => {
      const failure: ParsedFailure = {
        eventId: 'test-12',
        failureType: 'test_failure',
        errorMessage: 'Test failed',
        affectedFiles: [],
        context: 'Test suite failed'
      };

      const measures = generatePreventiveMeasures(failure);

      // Should contain spooky warning phrase
      expect(measures.toLowerCase()).toContain('spirits warn');

      // Should mention pattern repetition
      expect(measures.toLowerCase()).toContain('pattern');

      // Should contain numbered measures
      expect(measures).toMatch(/\d+\./);
    });

    it('should provide relevant preventive measures for dependency errors', () => {
      const failure: ParsedFailure = {
        eventId: 'test-13',
        failureType: 'dependency_error',
        errorMessage: 'Package not found',
        affectedFiles: [],
        context: 'npm install failed'
      };

      const measures = generatePreventiveMeasures(failure);

      expect(measures.toLowerCase()).toMatch(/lock file|dependencies|package/);
    });

    it('should provide relevant preventive measures for syntax errors', () => {
      const failure: ParsedFailure = {
        eventId: 'test-14',
        failureType: 'syntax_error',
        errorMessage: 'Unexpected token',
        affectedFiles: [],
        context: 'Compilation failed'
      };

      const measures = generatePreventiveMeasures(failure);

      expect(measures.toLowerCase()).toMatch(/lint|syntax|ide|pre-commit/);
    });

    it('should provide multiple preventive measures', () => {
      const failure: ParsedFailure = {
        eventId: 'test-15',
        failureType: 'timeout',
        errorMessage: 'Timeout exceeded',
        affectedFiles: [],
        context: 'Workflow timeout'
      };

      const measures = generatePreventiveMeasures(failure);

      // Should have multiple measures
      const measureCount = (measures.match(/\d+\./g) || []).length;
      expect(measureCount).toBeGreaterThan(0);
    });
  });
});
