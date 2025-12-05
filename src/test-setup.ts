/**
 * Test setup file for Vitest
 * Configures property-based testing with fast-check
 */

// Global test configuration for property-based testing
export const PBT_CONFIG = {
  numRuns: 100, // Minimum 100 iterations as per requirements
  verbose: true,
};

// Export for use in test files
import fc from 'fast-check';
export { fc };
