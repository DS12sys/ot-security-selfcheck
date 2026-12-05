export const STATUSES = ['not-started', 'partial', 'done', 'na'] as const;
export type Status = (typeof STATUSES)[number];

export interface Family {
  id: string;
  name: string;
}

export interface Control {
  id: string;
  family: string;
  title: string;
  summary: string;
  otConsideration?: string;
  sourceUrl: string;
}

export interface ControlSet {
  schemaVersion: 1;
  controlSetId: string;
  controlSetVersion: string;
  source: {
    title: string;
    revision: string;
    published: string;
    url: string;
    baseCatalog: string;
    note: string;
  };
  families: Family[];
  controls: Control[];
}

export interface Entry {
  status: Status;
  note: string;
  updatedAt: string;
}

export interface AppState {
  schemaVersion: 1;
  controlSetId: string;
  controlSetVersion: string;
  updatedAt: string;
  entries: Record<string, Entry>;
}

export const STATUS_LABELS: Record<Status, string> = {
  'not-started': 'Not started',
  partial: 'Partial',
  done: 'Done',
  na: 'Not applicable',
};

export const STATUS_GLYPHS: Record<Status, string> = {
  'not-started': '○',
  partial: '◐',
  done: '✓',
  na: '–',
};

/** Keys that must never be used as object property names from untrusted data. */
export const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Control IDs like AC-2, SC-7(3), or another set's IDs. No markup characters. */
export const CONTROL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9.()-]{0,31}$/;

export const MAX_NOTE_LENGTH = 10000;

export function isSafeId(id: string): boolean {
  return !FORBIDDEN_KEYS.has(id) && CONTROL_ID_PATTERN.test(id);
}
