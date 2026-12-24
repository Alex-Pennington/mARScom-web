// TEMPORARY: pictures of GUIDE for one screen in new:en and new:ste.
import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'pictures.spec.ts', reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5173', ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
  webServer: { command: 'npx vite --host 127.0.0.1 --port 5173 --strictPort', cwd: '..', url: 'http://127.0.0.1:5173/', reuseExistingServer: false },
});
