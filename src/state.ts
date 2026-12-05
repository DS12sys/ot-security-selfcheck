import type { AppState, ControlSet, Entry, Status } from './types';
import { isSafeId } from './types';

export type Action =
  | { type: 'setStatus'; id: string; status: Status }
  | { type: 'setNote'; id: string; note: string }
  | { type: 'replace'; state: AppState }
  | { type: 'clear'; controlSet: ControlSet };

/** Entries live on a null-prototype object so no ID can reach Object.prototype. */
export function emptyEntries(): Record<string, Entry> {
  return Object.create(null) as Record<string, Entry>;
}

export function createEmptyState(cs: ControlSet, now: string): AppState {
  return {
    schemaVersion: 1,
    controlSetId: cs.controlSetId,
    controlSetVersion: cs.controlSetVersion,
    updatedAt: now,
    entries: emptyEntries(),
  };
}

function withEntry(state: AppState, id: string, next: Entry): AppState {
  const entries = Object.assign(emptyEntries(), state.entries);
  if (next.status === 'not-started' && next.note === '') delete entries[id];
  else entries[id] = next;
  return { ...state, updatedAt: next.updatedAt, entries };
}

export function reducer(state: AppState, action: Action, now: string): AppState {
  switch (action.type) {
    case 'setStatus':
    case 'setNote': {
      if (!isSafeId(action.id)) return state;
      const prev = Object.hasOwn(state.entries, action.id) ? state.entries[action.id] : undefined;
      const status = action.type === 'setStatus' ? action.status : (prev?.status ?? 'not-started');
      const note = action.type === 'setNote' ? action.note : (prev?.note ?? '');
      if (status === (prev?.status ?? 'not-started') && note === (prev?.note ?? '')) return state;
      return withEntry(state, action.id, { status, note, updatedAt: now });
    }
    case 'replace':
      return action.state;
    case 'clear':
      return createEmptyState(action.controlSet, now);
  }
}

export interface Progress {
  total: number;
  done: number;
  partial: number;
  na: number;
  /** Controls in the set with any status other than not started. */
  marked: number;
  byFamily: Record<string, { total: number; done: number }>;
}

export function computeProgress(state: AppState, cs: ControlSet): Progress {
  const p: Progress = { total: cs.controls.length, done: 0, partial: 0, na: 0, marked: 0, byFamily: {} };
  for (const f of cs.families) p.byFamily[f.id] = { total: 0, done: 0 };
  for (const c of cs.controls) {
    const fam = p.byFamily[c.family]!;
    fam.total++;
    const status = Object.hasOwn(state.entries, c.id) ? state.entries[c.id]!.status : 'not-started';
    if (status === 'done') { p.done++; fam.done++; }
    else if (status === 'partial') p.partial++;
    else if (status === 'na') p.na++;
  }
  p.marked = p.done + p.partial + p.na;
  return p;
}

export function orphanIds(state: AppState, cs: ControlSet): string[] {
  const known = new Set(cs.controls.map((c) => c.id));
  return Object.keys(state.entries).filter((id) => !known.has(id)).sort();
}
