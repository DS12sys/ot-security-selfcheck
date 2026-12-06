import type { AppState, ControlSet, Status } from '../types';
import { STATUSES, MAX_NOTE_LENGTH } from '../types';
import { reducer, orphanIds, type Action } from '../state';
import { BANNER_TEXT, COPY, PRIVACY_TEXT } from '../copy';
import { loadState, saveState, clearStoredData, type SaveResult } from '../data/storage';
import { toCsv } from '../data/csv';
import { toJsonExport, exportFilename } from '../data/importExport';
import { downloadFile } from '../data/download';
import { readImportFile } from '../data/readImportFile';
import { watchOtherTabs } from '../data/otherTabs';
import { el } from '../components/el';
import { createConfirmDialog } from '../components/confirmDialog';
import { createControlList } from '../components/controlList';
import { createProgressSummary } from '../components/progressSummary';
import { createPageFooter } from '../components/pageFooter';

// The checklist screen: the whole app. It lays out the page, keeps the
// current answers in `state`, saves after every change, and handles the
// export, import and clear buttons.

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

  // ---------- page layout ----------
  const progress = createProgressSummary(doc, cs);
  const saveStatus = el(doc, 'span', { id: 'save-status', class: 'save-status' });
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
  const importDialog = createConfirmDialog(doc, 'dialog-import', COPY.importTitle, COPY.importConfirm);
  const clearDialog = createConfirmDialog(doc, 'dialog-clear', COPY.clearTitle, COPY.clearConfirm);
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
      el(doc, 'div', { class: 'progress-block' }, [progress.bar, el(doc, 'div', { class: 'progress-line' }, [progress.text, saveStatus])]),
      el(doc, 'div', { class: 'toolbar' }, [btnCsv, btnJson, btnImport, btnClear, fileInput]),
    ]),
    errorAlert,
    message,
    live,
    main,
    createPageFooter(doc, cs),
    importDialog.dialog,
    clearDialog.dialog,
  );

  if (loaded.problem === 'unavailable') storageAlert.textContent = COPY.storageUnavailable;
  else if (loaded.problem === 'unreadable') storageAlert.textContent = COPY.storageUnreadable;

  // ---------- drawing the checklist ----------
  function renderMain(): void {
    main.replaceChildren(...createControlList(doc, cs, state, flushNotes));
    updateCounts();
  }

  function updateCounts(): string {
    const { sentence, marked } = progress.update(state);
    const showEmpty = marked === 0 && orphanIds(state, cs).length === 0;
    if (showEmpty && !emptyState.isConnected) main.prepend(emptyState);
    else if (!showEmpty) emptyState.remove();
    return sentence;
  }

  // ---------- saving changes ----------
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

  /** Saves any notes still waiting for the typing pause. */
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

  // A status choice changed: save it now.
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

  // A note is being typed: save it after a short pause.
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

  // Another tab saved. Adopt its answers and keep any note this tab is still
  // typing. If this tab can't read them, keep our own answers on screen and say so.
  if (win) {
    watchOtherTabs(win, storage, cs, (fromOtherTab) => {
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
  }
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') flushNotes();
  });

  // ---------- export ----------
  btnCsv.addEventListener('click', () => {
    flushNotes();
    downloadFile(doc, toCsv(state, cs), exportFilename('csv', new Date()), 'text/csv;charset=utf-8');
  });
  btnJson.addEventListener('click', () => {
    flushNotes();
    downloadFile(doc, toJsonExport(state), exportFilename('json', new Date()), 'application/json');
  });

  // ---------- import ----------
  btnImport.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    const result = await readImportFile(file);
    if (!result.ok) return setError(result.message);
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
