import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    fileParallelism: false,
    pool: 'forks',
    globalSetup: ['./src/__tests__/setup/globalSetup.ts'],
    setupFiles: ['./src/__tests__/setup/testEnv.ts'],
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
