import { describe, it, expect } from 'vitest';
import { parseImport, toJsonExport, MAX_IMPORT_BYTES, exceedsDepth } from '../../src/data/importExport';
import { makeState, NOW } from './helpers';

const valid = () => makeState({ 'AC-2': { status: 'done', note: 'ok', updatedAt: NOW } });

describe('JSON export', () => {
  it('round-trips through import', () => {
    const s = valid();
    const r = parseImport(toJsonExport(s));
    expect(r).toEqual({ ok: true, state: s });
  });
  it('is pretty-printed plain JSON', () => {
    expect(toJsonExport(valid())).toContain('\n  "schemaVersion": 1');
  });
});

describe('import rejection', () => {
  it('rejects bad JSON', () => {
    expect(parseImport('{"schemaVersion": 1,')).toEqual({ ok: false, error: 'not-json' });
    expect(parseImport('')).toEqual({ ok: false, error: 'not-json' });
  });

  it('rejects files over 1 MB', () => {
    expect(MAX_IMPORT_BYTES).toBe(1024 * 1024);
    const big = JSON.stringify({ ...valid(), pad: 'x'.repeat(MAX_IMPORT_BYTES) });
    expect(parseImport(big)).toEqual({ ok: false, error: 'too-big' });
  });

  it('counts bytes, not characters, for the size cap', () => {
    const s = valid();
    s.entries['AC-2']!.note = '€'.repeat(9000); // 3 bytes each in UTF-8
    const text = JSON.stringify(s) + ' '.repeat(MAX_IMPORT_BYTES - 20000);
    expect(text.length).toBeLessThan(MAX_IMPORT_BYTES);
    expect(parseImport(text)).toEqual({ ok: false, error: 'too-big' });
  });

  it.each([
    ['an array', '[]'],
    ['a string', '"hello"'],
    ['null', 'null'],
    ['the wrong schemaVersion', JSON.stringify({ ...valid(), schemaVersion: 2 })],
    ['missing entries', JSON.stringify({ ...valid(), entries: undefined })],
    ['entries as an array', JSON.stringify({ ...valid(), entries: [] })],
    ['an unknown status', JSON.stringify(makeState({ 'AC-2': { status: 'compliant' as never, note: '', updatedAt: NOW } }))],
    ['a non-string note', JSON.stringify({ ...valid(), entries: { 'AC-2': { status: 'done', note: 5, updatedAt: NOW } } })],
    ['an extra entry field', JSON.stringify({ ...valid(), entries: { 'AC-2': { status: 'done', note: '', updatedAt: NOW, html: '<b>' } } })],
    ['an extra top-level field', JSON.stringify({ ...valid(), extra: true })],
    ['a bad control ID', JSON.stringify({ ...valid(), entries: { '<img src=x>': { status: 'done', note: '', updatedAt: NOW } } })],
    ['an oversized note', JSON.stringify({ ...valid(), entries: { 'AC-2': { status: 'done', note: 'x'.repeat(10001), updatedAt: NOW } } })],
  ])('rejects %s as the wrong schema', (_label, text) => {
    expect(parseImport(text)).toEqual({ ok: false, error: 'wrong-schema' });
  });

  it.each(['__proto__', 'constructor', 'prototype'])('rejects a %s key at the top level', (key) => {
    const text = JSON.stringify(valid()).replace('{', `{"${key}": {"polluted": true},`);
    expect(parseImport(text)).toEqual({ ok: false, error: 'wrong-schema' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects a __proto__ key inside entries', () => {
    const text = JSON.stringify(valid()).replace('"entries":{', '"entries":{"__proto__":{"status":"done","note":"","updatedAt":"x"},');
    expect(parseImport(text)).toEqual({ ok: false, error: 'wrong-schema' });
  });

  it('rejects a __proto__ key inside an entry', () => {
    const text = JSON.stringify(valid()).replace('"status":"done"', '"__proto__":{"x":1},"status":"done"');
    expect(parseImport(text)).toEqual({ ok: false, error: 'wrong-schema' });
  });

  it('rejects deep nesting without overflowing the stack', () => {
    const deep = '['.repeat(100000) + ']'.repeat(100000);
    expect(parseImport(deep)).toEqual({ ok: false, error: 'wrong-schema' });
    const deepObj = '{"a":'.repeat(50) + '1' + '}'.repeat(50);
    expect(parseImport(deepObj)).toEqual({ ok: false, error: 'wrong-schema' });
  });

  it('keeps orphan entries from another control set', () => {
    const s = makeState({ 'XX-1': { status: 'partial', note: 'old', updatedAt: NOW } });
    s.controlSetId = 'nist-sp800-82r4-starter';
    const r = parseImport(JSON.stringify(s));
    expect(r.ok && r.state.entries['XX-1']).toEqual({ status: 'partial', note: 'old', updatedAt: NOW });
  });

  it('returns entries without an Object prototype chain risk', () => {
    const r = parseImport(JSON.stringify(valid()));
    expect(r.ok).toBe(true);
    if (r.ok) expect(Object.getPrototypeOf(r.state.entries)).toBe(null);
  });
});

describe('exceedsDepth', () => {
  it('ignores brackets inside strings', () => {
    expect(exceedsDepth(JSON.stringify({ a: '[[[[[[[[[[[[[[[[[[[[[[' }), 3)).toBe(false);
  });
  it('handles escaped quotes inside strings', () => {
    expect(exceedsDepth('{"a":"\\"[[[[["}', 2)).toBe(false);
  });
  it('flags nesting beyond the limit', () => {
    expect(exceedsDepth('[[[[1]]]]', 3)).toBe(true);
    expect(exceedsDepth('[[[1]]]', 3)).toBe(false);
  });
});

describe('exportFilename', () => {
  it("uses the user's local date", async () => {
    const { exportFilename } = await import('../../src/data/importExport');
    const d = new Date(2026, 11, 31, 23, 30); // local time, late evening
    expect(exportFilename('csv', d)).toBe('ot-selfcheck-2026-12-31.csv');
  });
});
