// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { isFramed, renderFramedNotice } from '../../src/pages/FramedPage';
import { COPY } from '../../src/copy';

describe('frame-buster', () => {
  it('is not framed when top is the window itself', () => {
    expect(isFramed({ top: window, self: window } as unknown as Window)).toBe(false);
    expect(isFramed(window)).toBe(false);
  });

  it('is framed when top is another window', () => {
    expect(isFramed({ top: {}, self: window } as unknown as Window)).toBe(true);
  });

  it('treats a throwing top accessor as framed', () => {
    const w = { self: window } as unknown as Window;
    Object.defineProperty(w, 'top', { get() { throw new Error('blocked'); } });
    expect(isFramed(w)).toBe(true);
  });

  it('shows only a notice and a link that opens the page in its own tab', () => {
    document.body.innerHTML = '<div id="app"><noscript>x</noscript></div>';
    const root = document.getElementById('app')!;
    renderFramedNotice(root, 'https://example.test/ot/?a=1#x');
    expect(root.querySelector('article, button, input, textarea, main')).toBeNull();
    expect(root.querySelector('p')!.textContent).toBe(COPY.framed);
    const a = root.querySelector('a')!;
    expect(a.getAttribute('href')).toBe('https://example.test/ot/?a=1#x');
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.textContent).toBe(COPY.framedLink);
    expect(root.innerHTML).not.toMatch(/<script|on\w+=/i);
  });

  it('puts the URL in as an attribute value, never as markup', () => {
    document.body.innerHTML = '<div id="app"></div>';
    const root = document.getElementById('app')!;
    renderFramedNotice(root, 'https://example.test/"><img src=x onerror=alert(1)>');
    expect(root.querySelector('img')).toBeNull();
  });
});
