import raw from '../../src/data/controls.nist-sp800-82r3.v1.json';
import { validateControlSet } from '../../src/data/controlSet';
import type { AppState, ControlSet } from '../../src/types';

export const controlSet: ControlSet = validateControlSet(raw);
export const NOW = '2026-12-05T12:00:00.000Z';

export function makeState(entries: AppState['entries'] = {}): AppState {
  return {
    schemaVersion: 1,
    controlSetId: controlSet.controlSetId,
    controlSetVersion: controlSet.controlSetVersion,
    updatedAt: NOW,
    entries,
  };
}

/** Minimal in-memory Storage. `quota` simulates a full store. */
export class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  constructor(private quota = Infinity) {}
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  removeItem(k: string) { this.map.delete(k); }
  setItem(k: string, v: string) {
    if (v.length > this.quota) {
      const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e;
    }
    this.map.set(k, String(v));
  }
}
