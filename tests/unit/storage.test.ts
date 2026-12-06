import { describe, it, expect } from 'vitest';
import { STORAGE_KEY, UNREADABLE_KEY, loadState, saveState, clearStoredData } from '../../src/data/storage';
import { controlSet, makeState, MemoryStorage, NOW } from './helpers';

describe('storage round-trip', () => {
  it('uses the otcheck:v1 key', () => {
    expect(STORAGE_KEY).toBe('otcheck:v1');
  });

  it('saves and loads the same state', () => {
    const storage = new MemoryStorage();
    const s = makeState({
      'AC-2': { status: 'done', note: 'line 1\nline 2, "quoted"', updatedAt: NOW },
      'ZZ-1': { status: 'partial', note: '', updatedAt: NOW },
    });
    expect(saveState(storage, s)).toBe('saved');
    const loaded = loadState(storage, controlSet);
    expect(loaded.problem).toBe('none');
    expect(loaded.state).toEqual(s);
  });

  it('starts empty when nothing is saved', () => {
    const loaded = loadState(new MemoryStorage(), controlSet);
    expect(loaded.problem).toBe('none');
    expect(loaded.state.entries).toEqual({});
  });

  it('reports unavailable storage on load and save', () => {
    expect(loadState(null, controlSet).problem).toBe('unavailable');
    expect(saveState(null, makeState())).toBe('unavailable');
  });

  it('reports a full store', () => {
    const storage = new MemoryStorage(10);
    expect(saveState(storage, makeState())).toBe('full');
  });

  it('keeps unreadable saved data aside instead of losing it', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, '{not json');
    const loaded = loadState(storage, controlSet);
    expect(loaded.problem).toBe('unreadable');
    expect(loaded.state.entries).toEqual({});
    expect(storage.getItem(UNREADABLE_KEY)).toBe('{not json');
  });

  it('treats saved data with a bad shape as unreadable', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, entries: { 'AC-2': { status: 'hacked' } } }));
    expect(loadState(storage, controlSet).problem).toBe('unreadable');
  });

  it('can read without moving anything, for data another tab just wrote', () => {
    const storage = new MemoryStorage();
    const future = JSON.stringify({ schemaVersion: 2, entries: {} });
    storage.setItem(STORAGE_KEY, future);
    storage.setItem(UNREADABLE_KEY, 'earlier backup');
    const loaded = loadState(storage, controlSet, { moveUnreadable: false });
    expect(loaded.problem).toBe('unreadable');
    expect(storage.getItem(STORAGE_KEY)).toBe(future);
    expect(storage.getItem(UNREADABLE_KEY)).toBe('earlier backup');
  });

  it('clear removes both keys', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, 'x');
    storage.setItem(UNREADABLE_KEY, 'y');
    clearStoredData(storage);
    expect(storage.length).toBe(0);
  });
});

describe('loading a different control set', () => {
  it('restamps the current set and keeps the entries', () => {
    const storage = new MemoryStorage();
    const s = makeState({ 'XX-1': { status: 'done', note: '', updatedAt: NOW } });
    s.controlSetId = 'other-set';
    storage.setItem(STORAGE_KEY, JSON.stringify(s));
    const loaded = loadState(storage, controlSet).state;
    expect(loaded.controlSetId).toBe(controlSet.controlSetId);
    expect(loaded.entries['XX-1']?.status).toBe('done');
  });
});
