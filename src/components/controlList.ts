import type { AppState, ControlSet, Entry } from '../types';
import { orphanIds } from '../state';
import { COPY } from '../copy';
import { el } from './el';
import { createControlCard } from './controlCard';
import { createOrphanCard } from './orphanCard';

// The body of the checklist: one section per control family, each with its
// control cards, then a section for any saved answers that no longer match a
// control. Family progress lines start empty; the progress summary fills them.

const entryOf = (state: AppState, id: string): Entry | undefined =>
  Object.hasOwn(state.entries, id) ? state.entries[id] : undefined;

export function createControlList(
  doc: Document,
  cs: ControlSet,
  state: AppState,
  onNoteBlur: () => void,
): Node[] {
  const sections: Node[] = [];
  for (const fam of cs.families) {
    const controls = cs.controls.filter((c) => c.family === fam.id);
    if (controls.length === 0) continue;
    const headingId = `family-${fam.id}`;
    sections.push(
      el(doc, 'section', { 'aria-labelledby': headingId, class: 'family' }, [
        el(doc, 'div', { class: 'family-head' }, [
          el(doc, 'h2', { id: headingId, text: `${fam.id} – ${fam.name}` }),
          el(doc, 'p', { id: `family-progress-${fam.id}`, class: 'family-progress' }),
        ]),
        ...controls.map((c) => createControlCard(doc, c, entryOf(state, c.id), onNoteBlur)),
      ]),
    );
  }

  const orphans = orphanIds(state, cs);
  if (orphans.length > 0) {
    sections.push(
      el(doc, 'section', { id: 'orphans', 'aria-labelledby': 'orphans-heading', class: 'family orphans' }, [
        el(doc, 'h2', { id: 'orphans-heading', text: COPY.orphanHeading }),
        el(doc, 'p', { text: COPY.orphanBody }),
        ...orphans.map((id) => createOrphanCard(doc, id, entryOf(state, id)!)),
      ]),
    );
  }
  return sections;
}
