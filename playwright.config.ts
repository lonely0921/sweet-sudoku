import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173/sweet-sudoku/',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'iphone-portrait',
      use: { ...devices['iPhone 15'] },
    },
    {
      name: 'iphone-landscape',
      use: { ...devices['iPhone 15 landscape'] },
    },
    {
      name: 'ipad',
      use: { ...devices['iPad (gen 7)'] },
    },
  ],
  webServer: {
    command: 'npm run dev -- --port 4173',
    url: 'http://localhost:4173/sweet-sudoku/',
    reuseExistingServer: !process.env.CI,
  },
});
