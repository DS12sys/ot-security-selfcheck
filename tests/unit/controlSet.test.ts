import { describe, it, expect } from 'vitest';
import raw from '../../src/data/controls.nist-sp800-82r3.v1.json';
import { validateControlSet } from '../../src/data/controlSet';

const clone = () => JSON.parse(JSON.stringify(raw));

describe('control data file', () => {
  it('passes validation', () => {
    expect(() => validateControlSet(raw)).not.toThrow();
  });

  it('has the 21 starter controls from the plan, in order', () => {
    const ids = validateControlSet(raw).controls.map((c) => c.id);
    expect(ids).toEqual([
      'AC-2', 'AC-3', 'AC-17', 'AU-2', 'AU-6', 'CM-2', 'CM-7', 'CM-8', 'CP-9', 'CP-10',
      'IA-2', 'IA-5', 'IR-4', 'IR-8', 'PE-3', 'RA-5', 'SC-7', 'SC-8', 'SI-2', 'SI-3', 'SI-4',
    ]);
  });

  it('keeps every summary and OT note under 250 characters', () => {
    for (const c of validateControlSet(raw).controls) {
      expect(c.summary.length).toBeLessThan(250);
      expect((c.otConsideration ?? '').length).toBeLessThan(250);
    }
  });

  it('records the licensing split and the selection caveat in source.note', () => {
    const note = validateControlSet(raw).source.note;
    expect(note).toContain('U.S. Government works not subject to U.S. copyright');
    expect(note).toContain('licensed under MIT');
    expect(note).toMatch(/OSCAL/);
    expect(note).toMatch(/selected from SP 800-53 Rev\. 5 for OT use/);
  });
});

describe('validateControlSet', () => {
  it('rejects a non-object', () => {
    expect(() => validateControlSet(null)).toThrow();
    expect(() => validateControlSet([])).toThrow();
  });
  it('rejects the wrong schemaVersion', () => {
    const d = clone(); d.schemaVersion = 2;
    expect(() => validateControlSet(d)).toThrow(/schemaVersion/);
  });
  it('rejects duplicate control IDs', () => {
    const d = clone(); d.controls[1].id = d.controls[0].id;
    expect(() => validateControlSet(d)).toThrow(/duplicate/i);
  });
  it('rejects a control whose family is not listed', () => {
    const d = clone(); d.controls[0].family = 'ZZ';
    expect(() => validateControlSet(d)).toThrow(/family/i);
  });
  it('rejects a summary of 250 characters or more', () => {
    const d = clone(); d.controls[0].summary = 'x'.repeat(250);
    expect(() => validateControlSet(d)).toThrow(/summary/i);
  });
  it('rejects a missing title', () => {
    const d = clone(); delete d.controls[0].title;
    expect(() => validateControlSet(d)).toThrow(/title/i);
  });
  it('rejects a non-https source URL', () => {
    const d = clone(); d.controls[0].sourceUrl = 'javascript:alert(1)';
    expect(() => validateControlSet(d)).toThrow(/sourceUrl/i);
  });
});
