import type { Control, Entry, Status } from '../types';
import { STATUSES, STATUS_GLYPHS, STATUS_LABELS, MAX_NOTE_LENGTH } from '../types';
import { COPY } from '../copy';
import { el } from './el';

// One control on the checklist: its title and summary, the four status
// choices, and a notes box. The page listens for changes on the whole list,
// so the inputs carry `data-control` with the control's ID.

export function createControlCard(
  doc: Document,
  control: Control,
  entry: Entry | undefined,
  onNoteBlur: () => void,
): HTMLElement {
  const current: Status = entry?.status ?? 'not-started';
  const fieldset = el(doc, 'fieldset', { class: 'status' }, [
    el(doc, 'legend', { class: 'visually-hidden', text: `Status for ${control.id}` }),
  ]);
  for (const s of STATUSES) {
    const id = `status-${control.id}-${s}`;
    const input = el(doc, 'input', { type: 'radio', id, name: `status-${control.id}`, value: s, 'data-control': control.id });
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

  const noteId = `note-${control.id}`;
  const hintId = `hint-${control.id}`;
  const textarea = el(doc, 'textarea', {
    id: noteId,
    rows: 2,
    'aria-describedby': hintId,
    maxlength: MAX_NOTE_LENGTH,
    'data-control': control.id,
  });
  textarea.value = entry?.note ?? '';
  textarea.addEventListener('blur', onNoteBlur);

  return el(doc, 'article', { class: 'control', id: `control-${control.id}` }, [
    el(doc, 'h3', { text: `${control.id} ${control.title}` }),
    el(doc, 'p', { class: 'summary-text', text: control.summary }),
    fieldset,
    el(doc, 'div', { class: 'note' }, [
      el(doc, 'label', { for: noteId, text: COPY.noteLabel }),
      textarea,
      el(doc, 'p', { id: hintId, class: 'hint', text: COPY.noteHint }),
    ]),
  ]);
}
