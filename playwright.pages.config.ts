import { defineConfig } from '@playwright/test';
import { makeConfig } from './playwright.config';

// The same suite against a GitHub Pages-style build: BASE_PATH=/ot-security-selfcheck/,
// served under that subpath. Run with `npm run test:e2e:pages`.
export const PAGES_BASE_PATH = '/ot-security-selfcheck/';

export default defineConfig(makeConfig({ basePath: PAGES_BASE_PATH, port: 4174, outDir: 'dist-pages' }));
