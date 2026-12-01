// TEMPORARY: diagnose Breakdown offline in Firefox. Removed before merge.
import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
export default defineConfig({
  testDir: here('.'),
  testMatch: 'ff.spec.mjs',
  timeout: 120_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/', serviceWorkers: 'allow' },
  webServer: { command: `node "${here('serve.mjs')}" "${process.env.C8_SITE}" 4173`, url: 'http://localhost:4173/index.html', stdout: 'ignore' },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
