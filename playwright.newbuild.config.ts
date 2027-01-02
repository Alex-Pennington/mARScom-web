import { defineConfig, devices } from '@playwright/test';

// web#69: two real page builds behind one real appliance-core. The spec starts the station programs itself.
// The built page connects to ws://127.0.0.1:4101/ws, so the core's web port is 4101: nothing else may hold it.
export default defineConfig({
  testDir: 'e2e-newbuild',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4101',
    trace: 'off',
    ...(process.env.GALE_CHROME ? { launchOptions: { executablePath: process.env.GALE_CHROME } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } }],
});
