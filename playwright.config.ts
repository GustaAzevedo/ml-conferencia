import { defineConfig, devices } from '@playwright/test';

/** Uses the whole system, already running. Start it with the start script, then run "npm run e2e". */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'node_modules/.e2e',
  timeout: 30_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: process.env['BASE_URL'] ?? 'http://localhost:8088',
    locale: 'en-US',
  },
});
