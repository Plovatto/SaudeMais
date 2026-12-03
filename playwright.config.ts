import { defineConfig, devices } from '@playwright/test';
import { API_URL, WEB_ORIGIN } from './e2e/support/env';

const CI = Boolean(process.env.CI);

const viewports = {
  mobile: { width: 402, height: 874 },
  desktop: { width: 1280, height: 800 },
};

const browsers = {
  chromium: devices['Desktop Chrome'],
  webkit: devices['Desktop Safari'],
};

const ENGLISH_SPEC = /english\.spec\.ts/;

const matrix = Object.entries(browsers).flatMap(([browser, device]) =>
  Object.entries(viewports).map(([size, viewport]) => ({
    name: `${browser}-${size}`,
    testMatch: /\.spec\.ts/,
    testIgnore: ENGLISH_SPEC,
    dependencies: ['setup'],
    use: { ...device, viewport },
  })),
);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: CI,
  retries: 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `${WEB_ORIGIN}/`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    ...matrix,
    {
      name: 'english',
      testMatch: ENGLISH_SPEC,
      dependencies: matrix.map(({ name }) => name),
      use: { ...browsers.chromium, viewport: viewports.desktop },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url: `${WEB_ORIGIN}/`,
    reuseExistingServer: !CI,
    timeout: 180_000,
    env: { VITE_API_URL: API_URL },
  },
});
