import type { AppState, Control, ControlSet, Entry, Status } from './types';
import { STATUSES, STATUS_GLYPHS, STATUS_LABELS, MAX_NOTE_LENGTH } from './types';
import { reducer, computeProgress, orphanIds, type Action } from './state';
import { loadState, saveState, clearStoredData, STORAGE_KEY, type SaveResult } from './storage';
import { toCsv } from './csv';
import { parseImport, toJsonExport, exportFilename, MAX_IMPORT_BYTES } from './importExport';
import { APP_VERSION, BANNER_TEXT, CITATION_TEXT, COPY, FOOTER_TEXT, PRIVACY_TEXT } from './copy';

// Every piece of text goes into the DOM through textContent, value or a
// fixed attribute. Nothing here ever assigns innerHTML.

type Attrs = Record<string, string | number | boolean | undefined>;

function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Attrs = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'text') node.textContent = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) node.append(typeof c === 'string' ? doc.createTextNode(c) : c);
  return node;
}

export interface MountOptions {
  controlSet: ControlSet;
  storage: Storage | null;
  now?: () => string;
  /** Debounce for saving notes while typing. */
  noteDelayMs?: number;
}

export interface AppHandle {
  getState(): AppState;
  flushNotes(): void;
}

const entryOf = (state: AppState, id: string): Entry | undefined =>
  Object.hasOwn(state.entries, id) ? state.entries[id] : undefined;

export function mountApp(root: HTMLElement, opts: MountOptions): AppHandle {
  const doc = root.ownerDocument;
  const cs = opts.controlSet;
  const storage = opts.storage;
  const now = opts.now ?? (() => new Date().toISOString());
  const noteDelay = opts.noteDelayMs ?? 500;

  const loaded = loadState(storage, cs);
  let state = loaded.state;
  const pendingNotes = new Map<string, string>();
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  // ---------- static shell ----------
  const saveStatus = el(doc, 'span', { id: 'save-status', class: 'save-status' });
  const progressText = el(doc, 'p', { id: 'progress-text', class: 'progress-text' });
  const progress = el(doc, 'progress', { id: 'progress', max: cs.controls.length, value: 0, 'aria-labelledby': 'progress-text' });
  const storageAlert = el(doc, 'div', { id: 'storage-alert', class: 'alert', role: 'alert' });
  const errorAlert = el(doc, 'div', { id: 'error', class: 'alert', role: 'alert' });
  const message = el(doc, 'p', { id: 'message', class: 'message' });
  const live = el(doc, 'div', { id: 'live', class: 'visually-hidden', 'aria-live': 'polite' });

  const btnCsv = el(doc, 'button', { type: 'button', id: 'export-csv', text: COPY.exportCsv });
  const btnJson = el(doc, 'button', { type: 'button', id: 'export-json', text: COPY.exportJson });
  const btnImport = el(doc, 'button', { type: 'button', id: 'import-json', text: COPY.importJson });
  const btnClear = el(doc, 'button', { type: 'button', id: 'clear-all', class: 'danger-outline', text: COPY.clearAll });
  const fileInput = el(doc, 'input', {
    type: 'file',
    id: 'import-file',
    accept: 'application/json,.json',
    class: 'visually-hidden',
    tabindex: -1,
    'aria-hidden': 'true',
  });

  const main = el(doc, 'main', { id: 'main', tabindex: -1 });
  const emptyState = el(doc, 'p', { id: 'empty-state', class: 'empty', text: COPY.empty });

  const sourceLink = el(doc, 'a', { href: cs.source.url, rel: 'noopener noreferrer', text: 'nvlpubs.nist.gov' });
  const footer = el(doc, 'footer', {}, [
    el(doc, 'p', { text: FOOTER_TEXT }),
    el(doc, 'p', {}, [`${CITATION_TEXT} Read the source: `, sourceLink, `. v${APP_VERSION}`]),
  ]);

  const importDialog = buildDialog(doc, 'dialog-import', COPY.importTitle, COPY.importConfirm);
  const clearDialog = buildDialog(doc, 'dialog-clear', COPY.clearTitle, COPY.clearConfirm);
  clearDialog.body.textContent = COPY.clearBody;

  root.replaceChildren(
    el(doc, 'a', { class: 'skip', href: '#main', text: COPY.skip }),
    el(doc, 'header', {}, [
      el(doc, 'h1', { text: COPY.title }),
      el(doc, 'p', { class: 'subtitle', text: COPY.subtitle }),
    ]),
    el(doc, 'p', { class: 'banner', role: 'note', text: BANNER_TEXT }),
    el(doc, 'p', { class: 'privacy', text: PRIVACY_TEXT }),
    storageAlert,
    el(doc, 'div', { class: 'summary' }, [
      el(doc, 'div', { class: 'progress-block' }, [progress, el(doc, 'div', { class: 'progress-line' }, [progressText, saveStatus])]),
      el(doc, 'div', { class: 'toolbar' }, [btnCsv, btnJson, btnImport, btnClear, fileInput]),
    ]),
    errorAlert,
    message,
    live,
    main,
    footer,
    importDialog.dialog,
    clearDialog.dialog,
  );

  if (loaded.problem === 'unavailable') storageAlert.textContent = COPY.storageUnavailable;
  else if (loaded.problem === 'unreadable') storageAlert.textContent = COPY.storageUnreadable;

  // ---------- rendering ----------
  function renderMain(): void {
    const children: Node[] = [];
    for (const fam of cs.families) {
      const controls = cs.controls.filter((c) => c.family === fam.id);
      if (controls.length === 0) continue;
      const headingId = `family-${fam.id}`;
      children.push(
        el(doc, 'section', { 'aria-labelledby': headingId, class: 'family' }, [
          el(doc, 'div', { class: 'family-head' }, [
            el(doc, 'h2', { id: headingId, text: `${fam.id} – ${fam.name}` }),
            el(doc, 'p', { id: `family-progress-${fam.id}`, class: 'family-progress' }),
          ]),
          ...controls.map((c) => renderControl(c, entryOf(state, c.id))),
        ]),
      );
    }
    const orphans = orphanIds(state, cs);
    if (orphans.length > 0) {
      children.push(
        el(doc, 'section', { id: 'orphans', 'aria-labelledby': 'orphans-heading', class: 'family orphans' }, [
          el(doc, 'h2', { id: 'orphans-heading', text: COPY.orphanHeading }),
          el(doc, 'p', { text: COPY.orphanBody }),
          ...orphans.map((id) => renderOrphan(id, entryOf(state, id)!)),
        ]),
      );
    }
    main.replaceChildren(...children);
    updateCounts();
  }

  function renderControl(c: Control, entry: Entry | undefined): HTMLElement {
    const current: Status = entry?.status ?? 'not-started';
    const fieldset = el(doc, 'fieldset', { class: 'status' }, [
      el(doc, 'legend', { class: 'visually-hidden', text: `Status for ${c.id}` }),
    ]);
    for (const s of STATUSES) {
      const id = `status-${c.id}-${s}`;
      const input = el(doc, 'input', { type: 'radio', id, name: `status-${c.id}`, value: s, 'data-control': c.id });
      input.checked = s === current;
      fieldset.append(
        el(doc, 'div', { class: `option option-${s}` }, [
          input,
          el(doc, 'label', { for: id }, [
            el(doc, 'span', { class: 'glyph', 'aria-hidden': 'true', text: STATUS_GLYPHS[s] }),
            ` ${STATUS_LABELS[s]}`,
          ]),
        ]),
      );
    }
    const noteId = `note-${c.id}`;
    const hintId = `hint-${c.id}`;
    const textarea = el(doc, 'textarea', {
      id: noteId,
      rows: 2,
      'aria-describedby': hintId,
      maxlength: MAX_NOTE_LENGTH,
      'data-control': c.id,
    });
    textarea.value = entry?.note ?? '';
    textarea.addEventListener('blur', flushNotes);
    return el(doc, 'article', { class: 'control', id: `control-${c.id}` }, [
      el(doc, 'h3', { text: `${c.id} ${c.title}` }),
      el(doc, 'p', { class: 'summary-text', text: c.summary }),
      fieldset,
      el(doc, 'div', { class: 'note' }, [
        el(doc, 'label', { for: noteId, text: COPY.noteLabel }),
        textarea,
        el(doc, 'p', { id: hintId, class: 'hint', text: COPY.noteHint }),
      ]),
    ]);
  }

  function renderOrphan(id: string, entry: Entry): HTMLElement {
    const children: Node[] = [
      el(doc, 'h3', { text: id }),
      el(doc, 'p', { class: `orphan-status option-${entry.status}` }, [
        el(doc, 'span', { class: 'glyph', 'aria-hidden': 'true', text: STATUS_GLYPHS[entry.status] }),
        ` ${STATUS_LABELS[entry.status]}`,
      ]),
    ];
    if (entry.note) children.push(el(doc, 'p', { class: 'orphan-note', text: entry.note }));
    return el(doc, 'article', { class: 'control orphan' }, children);
  }

  function updateCounts(): string {
    const p = computeProgress(state, cs);
    const text = COPY.progress(p.done, p.total, p.partial, p.na);
    progressText.textContent = text;
    progress.value = p.done;
    for (const fam of cs.families) {
      const node = doc.getElementById(`family-progress-${fam.id}`);
      const f = p.byFamily[fam.id];
      if (node && f) node.textContent = COPY.familyProgress(f.done, f.total);
    }
    const showEmpty = p.marked === 0 && orphanIds(state, cs).length === 0;
    if (showEmpty && !emptyState.isConnected) main.prepend(emptyState);
    else if (!showEmpty) emptyState.remove();
    return text;
  }

  // ---------- state changes ----------
  function showSave(result: SaveResult): void {
    if (result === 'saved') {
      saveStatus.textContent = COPY.saved;
      if (storageAlert.textContent === COPY.storageFull) storageAlert.textContent = '';
    } else if (result === 'full') {
      saveStatus.textContent = COPY.notSavedFull;
      storageAlert.textContent = COPY.storageFull;
    } else {
      saveStatus.textContent = '';
      storageAlert.textContent = COPY.storageUnavailable;
    }
  }

  function commit(action: Action): boolean {
    const next = reducer(state, action, now());
    if (next === state) return false;
    state = next;
    showSave(saveState(storage, state));
    return true;
  }

  function flushNotes(): void {
    if (noteTimer !== undefined) clearTimeout(noteTimer);
    noteTimer = undefined;
    if (pendingNotes.size === 0) return;
    let changed = false;
    for (const [id, note] of pendingNotes) changed = commit({ type: 'setNote', id, note }) || changed;
    pendingNotes.clear();
    if (changed) updateCounts();
    else if (saveStatus.textContent === COPY.saving) saveStatus.textContent = COPY.saved;
  }

  function cancelPendingNotes(): void {
    if (noteTimer !== undefined) clearTimeout(noteTimer);
    noteTimer = undefined;
    pendingNotes.clear();
  }

  function setMessage(text: string): void {
    errorAlert.textContent = '';
    message.textContent = text;
    live.textContent = text;
  }

  function setError(text: string): void {
    message.textContent = '';
    errorAlert.textContent = text;
  }

  main.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLInputElement) || t.type !== 'radio' || !t.checked) return;
    const id = t.dataset.control;
    if (!id || !(STATUSES as readonly string[]).includes(t.value)) return;
    flushNotes();
    if (commit({ type: 'setStatus', id, status: t.value as Status })) {
      live.textContent = updateCounts();
    }
  });

  main.addEventListener('input', (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLTextAreaElement)) return;
    const id = t.dataset.control;
    if (!id) return;
    pendingNotes.set(id, t.value.slice(0, MAX_NOTE_LENGTH));
    if (storage) saveStatus.textContent = COPY.saving;
    if (noteTimer !== undefined) clearTimeout(noteTimer);
    noteTimer = setTimeout(flushNotes, noteDelay);
  });

  const win = doc.defaultView;
  win?.addEventListener('pagehide', flushNotes);

  // Another tab saved. Adopt its state so our next save doesn't overwrite it,
  // and keep any note this tab is still typing. If this tab can't read what the
  // other tab wrote (a newer schema, say), never move or delete it: keep our own
  // answers on screen and say so.
  win?.addEventListener('storage', (ev) => {
    if (ev.key !== STORAGE_KEY && ev.key !== null) return;
    const fromOtherTab = loadState(storage, cs, { moveUnreadable: false });
    if (fromOtherTab.problem === 'unreadable') {
      storageAlert.textContent = COPY.storageUnreadableOtherTab;
      return;
    }
    if (storageAlert.textContent === COPY.storageUnreadableOtherTab) storageAlert.textContent = '';
    const focusedId = doc.activeElement instanceof HTMLElement ? doc.activeElement.id : '';
    state = fromOtherTab.state;
    renderMain();
    for (const [id, note] of pendingNotes) {
      const ta = doc.getElementById(`note-${id}`);
      if (ta instanceof HTMLTextAreaElement) ta.value = note;
    }
    if (focusedId) doc.getElementById(focusedId)?.focus();
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') flushNotes();
  });

  // ---------- export ----------
  function download(text: string, filename: string, type: string): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = el(doc, 'a', { href: url, download: filename, class: 'visually-hidden' });
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  btnCsv.addEventListener('click', () => {
    flushNotes();
    download(toCsv(state, cs), exportFilename('csv', new Date()), 'text/csv;charset=utf-8');
  });
  btnJson.addEventListener('click', () => {
    flushNotes();
    download(toJsonExport(state), exportFilename('json', new Date()), 'application/json');
  });

  // ---------- import ----------
  btnImport.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) return setError(COPY.tooBig);
    let text: string;
    try {
      text = await file.text();
    } catch {
      return setError(COPY.badJson);
    }
    const result = parseImport(text);
    if (!result.ok) {
      return setError(result.error === 'too-big' ? COPY.tooBig : result.error === 'not-json' ? COPY.badJson : COPY.badSchema);
    }
    flushNotes();
    const incoming: AppState = { ...result.state, controlSetId: cs.controlSetId, controlSetVersion: cs.controlSetVersion };
    const n = Object.keys(state.entries).length;
    const m = Object.keys(incoming.entries).length;
    if (n > 0) {
      importDialog.body.textContent = COPY.importBody(n, m, file.name);
      if (!(await importDialog.confirm(btnImport))) return;
    }
    cancelPendingNotes();
    state = reducer(state, { type: 'replace', state: incoming }, now());
    showSave(saveState(storage, state));
    renderMain();
    setMessage(COPY.imported(m, orphanIds(state, cs).length));
  });

  // ---------- clear ----------
  btnClear.addEventListener('click', async () => {
    if (!(await clearDialog.confirm(btnClear))) return;
    cancelPendingNotes();
    clearStoredData(storage);
    state = reducer(state, { type: 'clear', controlSet: cs }, now());
    saveStatus.textContent = '';
    if (storageAlert.textContent !== COPY.storageUnavailable) storageAlert.textContent = '';
    renderMain();
    setMessage(COPY.cleared);
  });

  renderMain();

  return {
    getState: () => state,
    flushNotes,
  };
}

interface ConfirmDialog {
  dialog: HTMLDialogElement;
  body: HTMLParagraphElement;
  confirm(opener: HTMLElement): Promise<boolean>;
}

function buildDialog(doc: Document, id: string, title: string, confirmLabel: string): ConfirmDialog {
  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;
  const body = el(doc, 'p', { id: bodyId });
  const cancel = el(doc, 'button', { type: 'button', class: 'secondary', autofocus: true, text: COPY.cancel });
  const ok = el(doc, 'button', { type: 'button', class: 'danger', text: confirmLabel });
  const dialog = el(doc, 'dialog', { id, 'aria-labelledby': titleId, 'aria-describedby': bodyId }, [
    el(doc, 'h2', { id: titleId, text: title }),
    body,
    el(doc, 'div', { class: 'dialog-buttons' }, [ok, cancel]),
  ]);
  cancel.addEventListener('click', () => dialog.close('cancel'));
  ok.addEventListener('click', () => dialog.close('confirm'));

  return {
    dialog,
    body,
    confirm(opener) {
      return new Promise((resolve) => {
        dialog.returnValue = '';
        dialog.addEventListener(
          'close',
          () => {
            opener.focus();
            resolve(dialog.returnValue === 'confirm');
          },
          { once: true },
        );
        dialog.showModal();
        cancel.focus();
      });
    },
  };
}
