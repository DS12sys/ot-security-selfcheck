import type { AppState } from '../types';
import { validateSavedState } from './validate';

export const MAX_IMPORT_BYTES = 1024 * 1024;
/** Our format nests 3 levels deep; anything past this is not ours. */
const MAX_DEPTH = 8;

export type ImportError = 'not-json' | 'wrong-schema' | 'too-big';
export type ImportResult = { ok: true; state: AppState } | { ok: false; error: ImportError };

export function toJsonExport(state: AppState): string {
  return JSON.stringify(state, null, 2) + '\n';
}

/** Scans raw JSON text for bracket depth without parsing, skipping string contents. */
export function exceedsDepth(text: string, max: number): boolean {
  let depth = 0;
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    if (inString) {
      if (ch === 92 /* \ */) i++;
      else if (ch === 34 /* " */) inString = false;
    } else if (ch === 34) inString = true;
    else if (ch === 123 /* { */ || ch === 91 /* [ */) {
      if (++depth > max) return true;
    } else if (ch === 125 || ch === 93) depth--;
  }
  return false;
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function parseImport(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES || byteLength(text) > MAX_IMPORT_BYTES) return { ok: false, error: 'too-big' };
  if (exceedsDepth(text, MAX_DEPTH)) return { ok: false, error: 'wrong-schema' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not-json' };
  }
  const state = validateSavedState(data);
  return state ? { ok: true, state } : { ok: false, error: 'wrong-schema' };
}

export function exportFilename(ext: 'csv' | 'json', date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `ot-selfcheck-${local}.${ext}`;
}
