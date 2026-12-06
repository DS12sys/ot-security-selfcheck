import type { AppState, ControlSet, Status } from '../types';
import { STATUS_LABELS } from '../types';
import { orphanIds } from '../state';

const FORMULA_START = /^[\s]*[=+\-@\t\r]/;

/**
 * Quotes one CSV field (RFC 4180) and neutralises spreadsheet formulas
 * (OWASP CSV injection guidance) by prefixing a single quote.
 */
export function escapeCsvField(value: string): string {
  let v = value;
  if (FORMULA_START.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

const HEADER = ['Family', 'Control ID', 'Title', 'Status', 'Note', 'Updated'];

export function toCsv(state: AppState, cs: ControlSet): string {
  const familyName = new Map(cs.families.map((f) => [f.id, f.name]));
  const rows: string[][] = [HEADER];
  const entry = (id: string) => (Object.hasOwn(state.entries, id) ? state.entries[id] : undefined);
  for (const c of cs.controls) {
    const e = entry(c.id);
    const status: Status = e?.status ?? 'not-started';
    rows.push([familyName.get(c.family) ?? c.family, c.id, c.title, STATUS_LABELS[status], e?.note ?? '', e?.updatedAt ?? '']);
  }
  for (const id of orphanIds(state, cs)) {
    const e = entry(id)!;
    rows.push(['Not in this control set', id, '', STATUS_LABELS[e.status], e.note, e.updatedAt]);
  }
  return '﻿' + rows.map((r) => r.map(escapeCsvField).join(',')).join('\r\n') + '\r\n';
}
