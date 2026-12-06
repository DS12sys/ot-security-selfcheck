// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mountApp } from '../../src/pages/ChecklistPage';
import { STORAGE_KEY, UNREADABLE_KEY } from '../../src/data/storage';
import { BANNER_TEXT, PRIVACY_TEXT, FOOTER_TEXT, COPY } from '../../src/copy';
import { controlSet, makeState, MemoryStorage, NOW } from './helpers';

const XSS = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>';

function mount(storage: MemoryStorage | null = new MemoryStorage()) {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.getElementById('app')!;
  const app = mountApp(root, { controlSet, storage, now: () => NOW });
  return { root, app, storage };
}

function pick(id: string, status: string) {
  const input = document.getElementById(`status-${id}-${status}`) as HTMLInputElement;
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

beforeEach(() => {
  delete (window as unknown as Record<string, unknown>).__pwned;
});

describe('layout', () => {
  it('renders the fixed disclaimer, privacy text and footer', () => {
    mount();
    const banner = document.querySelector('[role="note"]')!;
    expect(banner.textContent).toBe(BANNER_TEXT);
    expect(BANNER_TEXT).toBe('Self-assessment aid only. This is not a compliance determination, audit, certification, or attestation, and it is not endorsed by NIST.');
    expect(document.body.textContent).toContain(PRIVACY_TEXT);
    expect(document.querySelector('footer')!.textContent).toContain(FOOTER_TEXT);
    expect(banner.querySelector('button')).toBeNull();
  });

  it('has one h1, an h2 per family and an h3 per control', () => {
    mount();
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelectorAll('main section h2')).toHaveLength(10);
    expect(document.querySelectorAll('main article h3')).toHaveLength(21);
    expect(document.querySelector('main h2')!.textContent).toBe('AC – Access Control');
  });

  it('gives each control a labelled radio group and a described textarea', () => {
    mount();
    const fs = document.querySelector('fieldset')!;
    expect(fs.querySelector('legend')!.textContent).toBe('Status for AC-2');
    expect(fs.querySelectorAll('input[type="radio"]')).toHaveLength(4);
    expect((document.getElementById('status-AC-2-not-started') as HTMLInputElement).checked).toBe(true);
    const ta = document.getElementById('note-AC-2')!;
    expect(ta.getAttribute('aria-describedby')).toBe('hint-AC-2');
    expect(document.querySelector('label[for="note-AC-2"]')!.textContent).toBe('Note (optional)');
    expect(document.getElementById('hint-AC-2')!.textContent).toBe("Don't include passwords, IP addresses or other plant details.");
  });

  it('shows the empty state until something is marked', () => {
    mount();
    expect(document.body.textContent).toContain('Nothing marked yet.');
    pick('AC-2', 'done');
    expect(document.body.textContent).not.toContain('Nothing marked yet.');
  });
});

describe('marking controls', () => {
  it('autosaves a status change and updates progress', () => {
    const { storage } = mount();
    pick('AC-2', 'done');
    pick('AC-3', 'partial');
    pick('SI-4', 'na');
    const saved = JSON.parse(storage!.getItem(STORAGE_KEY)!);
    expect(saved.entries['AC-2'].status).toBe('done');
    expect(document.getElementById('progress-text')!.textContent).toBe('1 of 21 done · 1 partial · 1 not applicable');
    expect((document.querySelector('progress') as HTMLProgressElement).value).toBe(1);
    expect(document.getElementById('family-progress-AC')!.textContent).toBe('1 of 3 done');
    expect(document.getElementById('save-status')!.textContent).toBe('Saved');
  });

  it('restores marks after a reload', () => {
    const { storage } = mount();
    pick('CM-8', 'done');
    mount(storage);
    expect((document.getElementById('status-CM-8-done') as HTMLInputElement).checked).toBe(true);
  });

  it('saves notes on blur', () => {
    const { storage } = mount();
    const ta = document.getElementById('note-AC-2') as HTMLTextAreaElement;
    ta.value = 'review vendor accounts';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.getElementById('save-status')!.textContent).toBe('Saving…');
    ta.dispatchEvent(new Event('blur'));
    expect(JSON.parse(storage!.getItem(STORAGE_KEY)!).entries['AC-2'].note).toBe('review vendor accounts');
    expect(document.getElementById('save-status')!.textContent).toBe('Saved');
  });

  it('shows the storage-full message', () => {
    mount(new MemoryStorage(50));
    pick('AC-2', 'done');
    expect(document.getElementById('save-status')!.textContent).toBe('Not saved: storage is full');
    expect(document.querySelector('[role="alert"]')!.textContent).toContain('storage is full');
  });

  it('warns when storage is unavailable', () => {
    mount(null);
    expect(document.querySelector('[role="alert"]')!.textContent).toBe(
      'This browser is blocking storage. Your answers will be lost when you close the tab. Export JSON to keep them.',
    );
  });
});

describe('HTML in notes stays inert', () => {
  it('puts a note with markup into the textarea as text', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(makeState({ 'AC-2': { status: 'done', note: XSS, updatedAt: NOW } })));
    mount(storage);
    expect((document.getElementById('note-AC-2') as HTMLTextAreaElement).value).toBe(XSS);
    expect(document.querySelectorAll('img, script')).toHaveLength(0);
    expect((window as unknown as Record<string, unknown>).__pwned).toBeUndefined();
  });

  it('shows orphan notes and IDs as text only', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify(makeState({ 'ZZ-1': { status: 'partial', note: XSS, updatedAt: NOW } })));
    mount(storage);
    const section = document.getElementById('orphans')!;
    expect(section.querySelector('h2')!.textContent).toBe('Not in this control set');
    expect(section.textContent).toContain(XSS);
    expect(document.querySelectorAll('img, script')).toHaveLength(0);
    expect((window as unknown as Record<string, unknown>).__pwned).toBeUndefined();
  });

  it('hides the orphan section when there are none', () => {
    mount();
    expect(document.getElementById('orphans')).toBeNull();
  });
});

describe('import through the UI', () => {
  async function importText(text: string, name = 'answers.json', size?: number) {
    const input = document.getElementById('import-file') as HTMLInputElement;
    const file = new File([text], name, { type: 'application/json' });
    if (size !== undefined) Object.defineProperty(file, 'size', { value: size });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 20));
  }

  it('imports into an empty checklist without asking and reports orphans', async () => {
    const { storage } = mount();
    const incoming = makeState({
      'AC-2': { status: 'done', note: '', updatedAt: NOW },
      'ZZ-1': { status: 'partial', note: XSS, updatedAt: NOW },
    });
    await importText(JSON.stringify(incoming));
    expect((document.getElementById('status-AC-2-done') as HTMLInputElement).checked).toBe(true);
    expect(document.getElementById('message')!.textContent).toBe(
      "Imported 2 answers. 1 aren't in this control set and are listed at the bottom.",
    );
    expect(document.getElementById('orphans')).not.toBeNull();
    expect(document.querySelectorAll('img, script')).toHaveLength(0);
    expect(JSON.parse(storage!.getItem(STORAGE_KEY)!).entries['ZZ-1'].status).toBe('partial');
  });

  it.each([
    ['not JSON', '{oops', undefined, "That file isn't valid JSON. Nothing was changed."],
    ['the wrong schema', '{"hello":1}', undefined, "That file isn't an OT Self-Check export. Nothing was changed."],
    ['over 1 MB', '{}', 2 * 1024 * 1024, 'That file is over 1 MB. Nothing was changed.'],
  ])('rejects a file that is %s and changes nothing', async (_l, text, size, msg) => {
    const { storage } = mount();
    pick('AC-2', 'done');
    const before = storage!.getItem(STORAGE_KEY);
    await importText(text as string, 'bad.json', size as number | undefined);
    expect(document.getElementById('error')!.textContent).toBe(msg);
    expect(storage!.getItem(STORAGE_KEY)).toBe(before);
    expect((document.getElementById('status-AC-2-done') as HTMLInputElement).checked).toBe(true);
  });
});

describe('two tabs open at once', () => {
  it("picks up another tab's save instead of overwriting it later", () => {
    const { storage } = mount();
    pick('AC-2', 'done');
    // Another tab saves a different answer.
    const other = makeState({
      'AC-2': { status: 'done', note: '', updatedAt: NOW },
      'SI-4': { status: 'partial', note: 'from tab B', updatedAt: NOW },
    });
    storage!.setItem(STORAGE_KEY, JSON.stringify(other));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect((document.getElementById('status-SI-4-partial') as HTMLInputElement).checked).toBe(true);
    pick('CM-8', 'done');
    const saved = JSON.parse(storage!.getItem(STORAGE_KEY)!);
    expect(Object.keys(saved.entries).sort()).toEqual(['AC-2', 'CM-8', 'SI-4']);
  });

  it('keeps a note being typed when another tab saves', () => {
    const { storage } = mount();
    const ta = document.getElementById('note-AC-3') as HTMLTextAreaElement;
    ta.value = 'half typed';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    storage!.setItem(STORAGE_KEY, JSON.stringify(makeState({ 'SI-2': { status: 'done', note: '', updatedAt: NOW } })));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect((document.getElementById('note-AC-3') as HTMLTextAreaElement).value).toBe('half typed');
    (document.getElementById('note-AC-3') as HTMLTextAreaElement).dispatchEvent(new Event('blur'));
    const saved = JSON.parse(storage!.getItem(STORAGE_KEY)!);
    expect(saved.entries['AC-3'].note).toBe('half typed');
    expect(saved.entries['SI-2'].status).toBe('done');
  });

  it("leaves another tab's unreadable data in place and keeps this tab's answers", () => {
    const { storage } = mount();
    pick('AC-2', 'done');
    storage!.setItem(UNREADABLE_KEY, 'earlier backup');
    // Another tab (say, a newer version of the app) writes data this version can't read.
    const future = JSON.stringify({ schemaVersion: 2, entries: { 'AC-2': { state: 'complete' } } });
    storage!.setItem(STORAGE_KEY, future);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));

    expect(storage!.getItem(STORAGE_KEY)).toBe(future);
    expect(storage!.getItem(UNREADABLE_KEY)).toBe('earlier backup');
    expect((document.getElementById('status-AC-2-done') as HTMLInputElement).checked).toBe(true);
    expect(document.getElementById('storage-alert')!.textContent).toBe(COPY.storageUnreadableOtherTab);
  });

  it('clears that alert when the other tab later writes readable data', () => {
    const { storage } = mount();
    storage!.setItem(STORAGE_KEY, '{not json');
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect(document.getElementById('storage-alert')!.textContent).toBe(COPY.storageUnreadableOtherTab);
    storage!.setItem(STORAGE_KEY, JSON.stringify(makeState({ 'SI-2': { status: 'done', note: '', updatedAt: NOW } })));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    expect(document.getElementById('storage-alert')!.textContent).toBe('');
    expect((document.getElementById('status-SI-2-done') as HTMLInputElement).checked).toBe(true);
  });
});
