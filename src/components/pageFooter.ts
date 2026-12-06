import type { ControlSet } from '../types';
import { APP_VERSION, CITATION_TEXT, FOOTER_TEXT } from '../copy';
import { el } from './el';

// The footer: the disclaimer, the NIST citation with a link to the source,
// and the app version.

export function createPageFooter(doc: Document, cs: ControlSet): HTMLElement {
  const sourceLink = el(doc, 'a', { href: cs.source.url, rel: 'noopener noreferrer', text: 'nvlpubs.nist.gov' });
  return el(doc, 'footer', {}, [
    el(doc, 'p', { text: FOOTER_TEXT }),
    el(doc, 'p', {}, [`${CITATION_TEXT} Read the source: `, sourceLink, `. v${APP_VERSION}`]),
  ]);
}
