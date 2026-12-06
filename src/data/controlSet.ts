import type { Control, ControlSet, Family } from '../types';
import { isSafeId } from '../types';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function str(o: Record<string, unknown>, key: string, where: string, max = 500): string {
  const v = o[key];
  if (typeof v !== 'string' || v.trim() === '' || v.length > max) {
    throw new Error(`Control set: ${where}.${key} must be a non-empty string`);
  }
  return v;
}

function httpsUrl(o: Record<string, unknown>, key: string, where: string): string {
  const v = str(o, key, where);
  if (!v.startsWith('https://')) throw new Error(`Control set: ${where}.${key} must be an https URL`);
  return v;
}

/** Validates the bundled control data file. Throws with a reason if it is malformed. */
export function validateControlSet(data: unknown): ControlSet {
  if (!isObj(data)) throw new Error('Control set: not an object');
  if (data.schemaVersion !== 1) throw new Error('Control set: unsupported schemaVersion');
  const controlSetId = str(data, 'controlSetId', 'root', 100);
  const controlSetVersion = str(data, 'controlSetVersion', 'root', 50);

  const src = data.source;
  if (!isObj(src)) throw new Error('Control set: missing source');
  const source = {
    title: str(src, 'title', 'source'),
    revision: str(src, 'revision', 'source'),
    published: str(src, 'published', 'source'),
    url: httpsUrl(src, 'url', 'source'),
    baseCatalog: str(src, 'baseCatalog', 'source'),
    note: str(src, 'note', 'source', 2000),
  };

  if (!Array.isArray(data.families) || data.families.length === 0) {
    throw new Error('Control set: families must be a non-empty array');
  }
  const families: Family[] = data.families.map((f, i) => {
    if (!isObj(f)) throw new Error(`Control set: family ${i} is not an object`);
    return { id: str(f, 'id', `families[${i}]`, 10), name: str(f, 'name', `families[${i}]`, 100) };
  });
  const familyIds = new Set(families.map((f) => f.id));
  if (familyIds.size !== families.length) throw new Error('Control set: duplicate family id');

  if (!Array.isArray(data.controls) || data.controls.length === 0) {
    throw new Error('Control set: controls must be a non-empty array');
  }
  const seen = new Set<string>();
  const controls: Control[] = data.controls.map((c, i) => {
    const where = `controls[${i}]`;
    if (!isObj(c)) throw new Error(`Control set: ${where} is not an object`);
    const id = str(c, 'id', where, 32);
    if (!isSafeId(id)) throw new Error(`Control set: ${where}.id is not a valid control ID`);
    if (seen.has(id)) throw new Error(`Control set: duplicate control id ${id}`);
    seen.add(id);
    const family = str(c, 'family', where, 10);
    if (!familyIds.has(family)) throw new Error(`Control set: ${where}.family ${family} is not listed`);
    const summary = str(c, 'summary', where, 249);
    const control: Control = {
      id,
      family,
      title: str(c, 'title', where, 200),
      summary,
      sourceUrl: httpsUrl(c, 'sourceUrl', where),
    };
    if (c.otConsideration !== undefined) control.otConsideration = str(c, 'otConsideration', where, 249);
    return control;
  });

  return { schemaVersion: 1, controlSetId, controlSetVersion, source, families, controls };
}
