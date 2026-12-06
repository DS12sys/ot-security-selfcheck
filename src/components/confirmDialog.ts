import { COPY } from '../copy';
import { el } from './el';

// A yes/no pop-up, used before importing over existing answers and before
// clearing everything. Cancel has focus first so Enter never destroys data.

export interface ConfirmDialog {
  dialog: HTMLDialogElement;
  /** The message line. Set its text before calling confirm(). */
  body: HTMLParagraphElement;
  /** Opens the dialog. Resolves true only if the user picks the confirm button. */
  confirm(opener: HTMLElement): Promise<boolean>;
}

export function createConfirmDialog(doc: Document, id: string, title: string, confirmLabel: string): ConfirmDialog {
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
