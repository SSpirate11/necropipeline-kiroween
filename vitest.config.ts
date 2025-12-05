import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
    // Configure property-based testing to run minimum 100 iterations
    setupFiles: ['./src/test-setup.ts'],
  },
});
