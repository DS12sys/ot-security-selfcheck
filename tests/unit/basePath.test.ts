import { describe, it, expect } from 'vitest';
import { resolveBase } from '../../vite.config';

describe('resolveBase (BASE_PATH for subpath hosting such as GitHub Pages)', () => {
  it('defaults to the site root when BASE_PATH is unset or empty', () => {
    expect(resolveBase(undefined)).toBe('/');
    expect(resolveBase('')).toBe('/');
    expect(resolveBase('  ')).toBe('/');
  });

  it('keeps a well-formed subpath as is', () => {
    expect(resolveBase('/ot-security-selfcheck/')).toBe('/ot-security-selfcheck/');
  });

  it('adds missing leading and trailing slashes', () => {
    expect(resolveBase('ot-security-selfcheck')).toBe('/ot-security-selfcheck/');
    expect(resolveBase('/ot-security-selfcheck')).toBe('/ot-security-selfcheck/');
  });

  it('refuses another origin, which the CSP would block anyway', () => {
    expect(() => resolveBase('https://cdn.example.com/')).toThrow(/BASE_PATH/);
    expect(() => resolveBase('//cdn.example.com/')).toThrow(/BASE_PATH/);
  });

  it('refuses a Git Bash-rewritten Windows path', () => {
    expect(() => resolveBase('C:/Program Files/Git/ot-security-selfcheck/')).toThrow(/MSYS_NO_PATHCONV/);
  });
});
