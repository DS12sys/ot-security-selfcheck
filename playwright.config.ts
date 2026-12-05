import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

// Avoids pulling in @types/node just for environment variables.
declare const process: { env: Record<string, string | undefined> };

// End-to-end tests run against the production build (with its CSP) served by
// `vite preview`, never the dev server.
const PORT = 4173;
export const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Builds the config for one hosting layout.
 * - basePath '/' (default): site at the server root, as `npm run test:e2e` has always run.
 * - basePath '/repo/': a GitHub Pages project site. The build gets BASE_PATH, the
 *   preview serves under that subpath, and baseURL includes it, so tests must
 *   navigate with relative URLs such as './'.
 * Each layout gets its own port and output folder so a reused server or a
 * leftover dist/ from the other layout can never be tested by mistake.
 */
export function makeConfig(opts: { basePath: string; port: number; outDir: string }): PlaywrightTestConfig {
  const { basePath, port, outDir } = opts;
  const origin = `http://127.0.0.1:${port}`;
  const baseURL = basePath === '/' ? origin : `${origin}${basePath}`;
  return {
    testDir: './e2e',
    outputDir: basePath === '/' ? './test-results' : './test-results/pages',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]] : 'list',
    use: {
      baseURL,
      acceptDownloads: true,
      screenshot: 'only-on-failure',
      trace: 'retain-on-failure',
    },
    projects: [
      {
        name: 'phone-375',
        use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } },
      },
      {
        name: 'desktop-1280',
        use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      },
    ],
    webServer: {
      // bypass-lock: another local preview may hold Vite's per-project lock.
      command: `npm run build -- --outDir ${outDir} && npx vite preview --outDir ${outDir} --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
      // Set explicitly (not inherited) so a stray BASE_PATH in the shell can't change the layout under test.
      env: { BASE_PATH: basePath },
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  };
}

export default defineConfig(makeConfig({ basePath: '/', port: PORT, outDir: 'dist' }));
