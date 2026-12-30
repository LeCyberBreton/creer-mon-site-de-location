import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:4173';

// Simulated phones. They do not replace a test on real ones.
export default defineConfig({
  testDir: 'test/app',
  forbidOnly: true,
  reporter: 'list',
  // Only the tests about installing and updating keep the offline copy. In the
  // others, simulated Safari sometimes stops for good when a page is left, then
  // opened again, while this copy is being made.
  use: { baseURL: url, locale: 'fr-FR', serviceWorkers: 'block' },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  // The Cloudflare runtime, so that the security headers are tested too.
  webServer: { command: 'npm run -s preview', url },
});
