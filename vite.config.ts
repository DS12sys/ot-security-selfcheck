/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';

// Avoids pulling in @types/node just for one environment variable.
declare const process: { env: Record<string, string | undefined> };

/**
 * Content Security Policy for the production build only. The dev server
 * needs a websocket and inline module scripts for HMR, so it runs without it.
 * Built output is one module script and one stylesheet, both same-origin.
 */
export const PRODUCTION_CSP = [
  "default-src 'self'",
  "connect-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/**
 * Normalises BASE_PATH into the Vite `base` for subpath hosting, e.g.
 * GitHub Pages project sites (`/ot-security-selfcheck/`). Unset means `/`.
 * Only same-origin paths are allowed: the CSP is `'self'`-only, so a
 * CDN or full-URL base would break every asset.
 */
export function resolveBase(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (value === '') return '/';
  if (/^[A-Za-z]:[\\/]/.test(value) || value.includes('\\')) {
    throw new Error(
      `BASE_PATH "${value}" looks like a Windows path. In Git Bash, prefix the command with MSYS_NO_PATHCONV=1.`,
    );
  }
  if (value.startsWith('//') || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    throw new Error(`BASE_PATH must be a path on this site, such as /repo-name/, not "${value}".`);
  }
  if (!/^[A-Za-z0-9._~\-/]+$/.test(value)) {
    throw new Error(`BASE_PATH "${value}" may only contain letters, digits, '.', '_', '~', '-' and '/'.`);
  }
  return `/${value.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
}

function productionCsp(): Plugin {
  return {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  // Set BASE_PATH=/repo-name/ when building for GitHub Pages; defaults to '/'.
  base: resolveBase(process.env.BASE_PATH),
  plugins: [productionCsp()],
  build: {
    // Keep everything as external same-origin files so the CSP needs no inline allowances.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
