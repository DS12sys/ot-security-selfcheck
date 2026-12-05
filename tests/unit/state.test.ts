import { describe, it, expect } from 'vitest';
import { createEmptyState, reducer, computeProgress, orphanIds } from '../../src/state';
import { controlSet, makeState, NOW } from './helpers';

const LATER = '2026-12-06T08:00:00.000Z';

describe('createEmptyState', () => {
  it('stamps the control set and has no entries', () => {
    const s = createEmptyState(controlSet, NOW);
    expect(s).toEqual({
      schemaVersion: 1,
      controlSetId: 'nist-sp800-82r3-starter',
      controlSetVersion: '1.0.0',
      updatedAt: NOW,
      entries: {},
    });
  });
});

describe('reducer', () => {
  it('sets a status and timestamps the entry and the state', () => {
    const s = reducer(makeState(), { type: 'setStatus', id: 'AC-2', status: 'done' }, LATER);
    expect(s.entries['AC-2']).toEqual({ status: 'done', note: '', updatedAt: LATER });
    expect(s.updatedAt).toBe(LATER);
  });

  it('does not mutate the previous state', () => {
    const before = makeState();
    const frozen = JSON.stringify(before);
    reducer(before, { type: 'setStatus', id: 'AC-2', status: 'done' }, LATER);
    expect(JSON.stringify(before)).toBe(frozen);
  });

  it('sets a note while keeping the status', () => {
    let s = reducer(makeState(), { type: 'setStatus', id: 'AC-2', status: 'partial' }, NOW);
    s = reducer(s, { type: 'setNote', id: 'AC-2', note: 'MFA on HMIs pending' }, LATER);
    expect(s.entries['AC-2']).toEqual({ status: 'partial', note: 'MFA on HMIs pending', updatedAt: LATER });
  });

  it('creates a not-started entry when only a note is written', () => {
    const s = reducer(makeState(), { type: 'setNote', id: 'SI-4', note: 'ask vendor' }, NOW);
    expect(s.entries['SI-4']?.status).toBe('not-started');
  });

  it('drops an entry that returns to not started with an empty note', () => {
    let s = reducer(makeState(), { type: 'setStatus', id: 'AC-2', status: 'done' }, NOW);
    s = reducer(s, { type: 'setStatus', id: 'AC-2', status: 'not-started' }, LATER);
    expect(s.entries['AC-2']).toBeUndefined();
  });

  it('returns the same object when nothing changes', () => {
    const s = reducer(makeState(), { type: 'setStatus', id: 'AC-2', status: 'done' }, NOW);
    expect(reducer(s, { type: 'setStatus', id: 'AC-2', status: 'done' }, LATER)).toBe(s);
  });

  it('replaces the whole state on import', () => {
    const incoming = makeState({ 'CM-8': { status: 'na', note: '', updatedAt: NOW } });
    expect(reducer(makeState(), { type: 'replace', state: incoming }, LATER)).toEqual(incoming);
  });

  it('clears to an empty state', () => {
    const s = makeState({ 'CM-8': { status: 'na', note: '', updatedAt: NOW } });
    const cleared = reducer(s, { type: 'clear', controlSet }, LATER);
    expect(cleared.entries).toEqual({});
    expect(cleared.updatedAt).toBe(LATER);
  });

  it('ignores a forbidden ID such as __proto__', () => {
    const s = makeState();
    const after = reducer(s, { type: 'setStatus', id: '__proto__', status: 'done' }, LATER);
    expect(after).toBe(s);
    expect(({} as Record<string, unknown>).status).toBeUndefined();
  });
});

describe('computeProgress', () => {
  it('counts overall and by family, ignoring orphans', () => {
    const s = makeState({
      'AC-2': { status: 'done', note: '', updatedAt: NOW },
      'AC-3': { status: 'done', note: '', updatedAt: NOW },
      'AC-17': { status: 'partial', note: '', updatedAt: NOW },
      'SI-4': { status: 'na', note: '', updatedAt: NOW },
      'IA-2': { status: 'not-started', note: 'later', updatedAt: NOW },
      'ZZ-99': { status: 'done', note: '', updatedAt: NOW },
    });
    const p = computeProgress(s, controlSet);
    expect(p).toMatchObject({ total: 21, done: 2, partial: 1, na: 1, marked: 4 });
    expect(p.byFamily['AC']).toEqual({ total: 3, done: 2 });
    expect(p.byFamily['SI']).toEqual({ total: 3, done: 0 });
  });
});

describe('orphanIds', () => {
  it('lists entries that are not in the control set, sorted', () => {
    const s = makeState({
      'AC-2': { status: 'done', note: '', updatedAt: NOW },
      'ZZ-9': { status: 'done', note: '', updatedAt: NOW },
      'AB-1': { status: 'partial', note: 'x', updatedAt: NOW },
    });
    expect(orphanIds(s, controlSet)).toEqual(['AB-1', 'ZZ-9']);
  });
});
