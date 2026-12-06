import type { AppState, Entry } from '../types';
import { FORBIDDEN_KEYS, MAX_NOTE_LENGTH, STATUSES, isSafeId } from '../types';
import { emptyEntries } from '../state';

const MAX_ENTRIES = 2000;
const TOP_KEYS = new Set(['schemaVersion', 'controlSetId', 'controlSetVersion', 'updatedAt', 'entries']);
const ENTRY_KEYS = new Set(['status', 'note', 'updatedAt']);

const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const shortString = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

function onlyKeys(o: Record<string, unknown>, allowed: Set<string>): boolean {
  return Object.keys(o).every((k) => allowed.has(k) && !FORBIDDEN_KEYS.has(k));
}

/**
 * Checks untrusted saved or imported data against the otcheck:v1 shape.
 * Returns a fresh, clean copy, or null if anything is off. Strict: unknown keys are rejected.
 */
export function validateSavedState(data: unknown): AppState | null {
  if (!isPlain(data) || !onlyKeys(data, TOP_KEYS)) return null;
  if (data.schemaVersion !== 1) return null;
  if (!shortString(data.controlSetId, 100) || data.controlSetId === '') return null;
  if (!shortString(data.controlSetVersion, 50)) return null;
  if (!shortString(data.updatedAt, 40)) return null;
  const raw = data.entries;
  if (!isPlain(raw)) return null;
  const ids = Object.keys(raw);
  if (ids.length > MAX_ENTRIES) return null;

  const entries = emptyEntries();
  for (const id of ids) {
    if (!isSafeId(id)) return null;
    const e = raw[id];
    if (!isPlain(e) || !onlyKeys(e, ENTRY_KEYS)) return null;
    if (!(STATUSES as readonly unknown[]).includes(e.status)) return null;
    if (!shortString(e.note, MAX_NOTE_LENGTH)) return null;
    if (!shortString(e.updatedAt, 40)) return null;
    entries[id] = { status: e.status as Entry['status'], note: e.note, updatedAt: e.updatedAt };
  }
  return {
    schemaVersion: 1,
    controlSetId: data.controlSetId,
    controlSetVersion: data.controlSetVersion,
    updatedAt: data.updatedAt,
    entries,
  };
}
