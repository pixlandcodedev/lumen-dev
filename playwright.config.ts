import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'artifacts/playwright/test-results',
  fullyParallel: false,
  retries: 0,
  timeout: 240_000,
  use: {
    baseURL: 'http://127.0.0.1:43124',
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 43124 --strictPort',
    url: 'http://127.0.0.1:43124',
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
