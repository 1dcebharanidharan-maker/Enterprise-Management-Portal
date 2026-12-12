import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir:   './tests',
  fullyParallel: false,       // run sequentially — tests share DB state
  forbidOnly: !!process.env.CI,
  retries:  process.env.CI ? 2 : 0,
  workers:  1,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL:          process.env.BASE_URL || 'http://localhost:5173',
    trace:            'on-first-retry',
    screenshot:       'only-on-failure',
    video:            'retain-on-failure',
    actionTimeout:    10_000,
    navigationTimeout:15_000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],

  // Expect both frontend and backend to already be running.
  // Start them manually or via docker-compose before running tests.
});
