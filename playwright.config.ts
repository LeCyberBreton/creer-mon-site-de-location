import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:4173';

// Simulated phones. They do not replace a test on real ones.
export default defineConfig({
  testDir: 'test/app',
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: url, locale: 'fr-FR' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: { command: 'npm run -s preview -- --host 127.0.0.1 --port 4173 --strictPort', url },
});
