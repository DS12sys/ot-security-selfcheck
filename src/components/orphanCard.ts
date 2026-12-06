import type { Entry } from '../types';
import { STATUS_GLYPHS, STATUS_LABELS } from '../types';
import { el } from './el';

// A read-only card for a saved answer whose control is no longer in the
// checklist (for example, after an import from another version).
// It shows what was saved so nothing disappears silently.

export function createOrphanCard(doc: Document, id: string, entry: Entry): HTMLElement {
  const children: Node[] = [
    el(doc, 'h3', { text: id }),
    el(doc, 'p', { class: `orphan-status option-${entry.status}` }, [
      el(doc, 'span', { class: 'glyph', 'aria-hidden': 'true', text: STATUS_GLYPHS[entry.status] }),
      ` ${STATUS_LABELS[entry.status]}`,
    ]),
  ];
  if (entry.note) children.push(el(doc, 'p', { class: 'orphan-note', text: entry.note }));
  return el(doc, 'article', { class: 'control orphan' }, children);
}
