import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Whole matches and music are simulated in some tests, which is slow on a busy computer.
  test: { testTimeout: 120_000 },
});
