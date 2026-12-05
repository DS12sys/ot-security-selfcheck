import { describe, it, expect } from 'vitest';
import config, { PRODUCTION_CSP } from '../../vite.config';
import html from '../../index.html?raw';

describe('production CSP', () => {
  it('locks the page to its own origin and blocks all connections', () => {
    expect(PRODUCTION_CSP).toContain("default-src 'self'");
    expect(PRODUCTION_CSP).toContain("connect-src 'none'");
    expect(PRODUCTION_CSP).not.toMatch(/unsafe-inline|unsafe-eval|https?:|data:|\*/);
  });

  it('is injected only by a build-time plugin', () => {
    const plugins = (config as { plugins: { name: string; apply?: string; transformIndexHtml?: (h: string) => string }[] }).plugins;
    const csp = plugins.find((p) => p.name === 'production-csp')!;
    expect(csp.apply).toBe('build');
    const out = csp.transformIndexHtml!(html);
    expect(out).toContain(`<meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`);
  });

  it('index.html loads nothing from another origin', () => {
    expect(html).not.toMatch(/(src|href)="(https?:)?\/\//);
  });
});
