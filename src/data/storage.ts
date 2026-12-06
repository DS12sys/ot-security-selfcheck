import type { AppState, ControlSet } from '../types';
import { createEmptyState } from '../state';
import { validateSavedState } from './validate';

export const STORAGE_KEY = 'otcheck:v1';
/** Where unreadable saved data is moved so it is never silently destroyed. */
export const UNREADABLE_KEY = 'otcheck:v1:unreadable';

export type LoadProblem = 'none' | 'unavailable' | 'unreadable';
export type SaveResult = 'saved' | 'full' | 'unavailable';

/** Returns localStorage if the browser lets us write to it, otherwise null. */
export function getBrowserStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = 'otcheck:probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export interface LoadOptions {
  /**
   * Move unreadable data to UNREADABLE_KEY and clear the live key (default true).
   * Pass false when reacting to another tab's write: that data may belong to a
   * newer version of the app, so this tab must not move or delete it.
   */
  moveUnreadable?: boolean;
}

export function loadState(
  storage: Storage | null,
  cs: ControlSet,
  opts: LoadOptions = {},
): { state: AppState; problem: LoadProblem } {
  const empty = createEmptyState(cs, new Date().toISOString());
  if (!storage) return { state: empty, problem: 'unavailable' };
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { state: empty, problem: 'unavailable' };
  }
  if (raw === null) return { state: empty, problem: 'none' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const state = validateSavedState(parsed);
  // Entries are keyed by control ID, so answers from another set are kept and shown as orphans.
  if (state) return { state: { ...state, controlSetId: cs.controlSetId, controlSetVersion: cs.controlSetVersion }, problem: 'none' };
  if (opts.moveUnreadable === false) return { state: empty, problem: 'unreadable' };
  try {
    storage.setItem(UNREADABLE_KEY, raw);
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Leave it where it is; we still start empty.
  }
  return { state: empty, problem: 'unreadable' };
}

function isQuotaError(e: unknown): boolean {
  return e instanceof Error && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

export function saveState(storage: Storage | null, state: AppState): SaveResult {
  if (!storage) return 'unavailable';
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return 'saved';
  } catch (e) {
    return isQuotaError(e) ? 'full' : 'unavailable';
  }
}

export function clearStoredData(storage: Storage | null): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(UNREADABLE_KEY);
  } catch {
    // Nothing more we can do.
  }
}
