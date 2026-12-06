import type { AppState, ControlSet } from '../types';
import { computeProgress } from '../state';
import { COPY } from '../copy';
import { el } from './el';

// The overall progress bar and sentence, plus the "3 of 4 done" line under
// each family heading.

export interface ProgressSummary {
  bar: HTMLProgressElement;
  text: HTMLParagraphElement;
  /** Refreshes every count. Returns the overall sentence and how many controls are marked. */
  update(state: AppState): { sentence: string; marked: number };
}

export function createProgressSummary(doc: Document, cs: ControlSet): ProgressSummary {
  const text = el(doc, 'p', { id: 'progress-text', class: 'progress-text' });
  const bar = el(doc, 'progress', { id: 'progress', max: cs.controls.length, value: 0, 'aria-labelledby': 'progress-text' });

  function update(state: AppState): { sentence: string; marked: number } {
    const p = computeProgress(state, cs);
    const sentence = COPY.progress(p.done, p.total, p.partial, p.na);
    text.textContent = sentence;
    bar.value = p.done;
    for (const fam of cs.families) {
      const node = doc.getElementById(`family-progress-${fam.id}`);
      const f = p.byFamily[fam.id];
      if (node && f) node.textContent = COPY.familyProgress(f.done, f.total);
    }
    return { sentence, marked: p.marked };
  }

  return { bar, text, update };
}
