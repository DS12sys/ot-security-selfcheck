import { describe, it, expect } from 'vitest';
import { escapeCsvField, toCsv } from '../../src/data/csv';
import { controlSet, makeState, NOW } from './helpers';

describe('escapeCsvField', () => {
  it('quotes every field', () => {
    expect(escapeCsvField('plain')).toBe('"plain"');
    expect(escapeCsvField('')).toBe('""');
  });
  it('keeps commas inside one field', () => {
    expect(escapeCsvField('a, b, c')).toBe('"a, b, c"');
  });
  it('doubles embedded quotes', () => {
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
  });
  it('keeps newlines inside the quoted field', () => {
    expect(escapeCsvField('one\ntwo\r\nthree')).toBe('"one\ntwo\r\nthree"');
  });
  it.each(['=', '+', '-', '@', '\t', '\r'])('neutralises a leading %j (formula injection)', (ch) => {
    const out = escapeCsvField(`${ch}HYPERLINK("http://x")`);
    expect(out.startsWith(`"'${ch}`)).toBe(true);
  });
  it('neutralises a formula after leading spaces', () => {
    expect(escapeCsvField('  =1+1')).toBe(`"'  =1+1"`);
  });
  it('leaves a non-leading = alone', () => {
    expect(escapeCsvField('a=b')).toBe('"a=b"');
  });
});

describe('toCsv', () => {
  const s = makeState({
    'AC-2': { status: 'done', note: '=cmd|"/c calc"!A1', updatedAt: NOW },
    'ZZ-9': { status: 'partial', note: 'from, elsewhere', updatedAt: NOW },
  });
  const csv = toCsv(s, controlSet);

  it('starts with a UTF-8 BOM and a header row', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split('\r\n')[0]).toBe('"Family","Control ID","Title","Status","Note","Updated"');
  });
  it('has one row per control plus orphans', () => {
    const rows = csv.slice(1).trimEnd().split('\r\n');
    expect(rows).toHaveLength(1 + 21 + 1);
  });
  it('escapes notes and labels statuses in words', () => {
    expect(csv).toContain(`"Access Control","AC-2","Account Management","Done","'=cmd|""/c calc""!A1","${NOW}"`);
    expect(csv).toContain('"Access Control","AC-3","Access Enforcement","Not started","",""');
  });
  it('lists orphans as not in this control set', () => {
    expect(csv).toContain(`"Not in this control set","ZZ-9","","Partial","from, elsewhere","${NOW}"`);
  });
});
