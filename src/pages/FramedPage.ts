import { COPY } from '../copy';

// Clickjacking defence. A meta CSP can't set frame-ancestors and GitHub Pages
// can't send headers, so the app checks for itself and refuses to render in a
// frame. Plain DOM calls only: nothing here needs an inline script or innerHTML.

/** True when this page is inside a frame. If the check itself fails, assume framed. */
export function isFramed(win: Window): boolean {
  try {
    return win.top !== win.self;
  } catch {
    return true;
  }
}

/** Replaces the app root with a short notice and a link that opens the page in its own tab. */
export function renderFramedNotice(root: HTMLElement, url: string): void {
  const doc = root.ownerDocument;
  const notice = doc.createElement('p');
  notice.className = 'alert';
  notice.setAttribute('role', 'alert');
  notice.textContent = COPY.framed;
  const link = doc.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = COPY.framedLink;
  const linkLine = doc.createElement('p');
  linkLine.append(link);
  root.replaceChildren(notice, linkLine);
}
