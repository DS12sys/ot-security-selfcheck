import type { ControlSet } from '../types';
import { loadState, STORAGE_KEY } from './storage';

export type LoadResult = ReturnType<typeof loadState>;

// When the checklist is open in two tabs and one saves, the browser tells the
// other. This reloads the saved answers so the next save doesn't overwrite
// them. If this tab can't read what the other tab wrote (a newer format, say),
// the data is left exactly where it is; the page decides what to show.

export function watchOtherTabs(
  win: Window,
  storage: Storage | null,
  cs: ControlSet,
  onChange: (fromOtherTab: LoadResult) => void,
): void {
  win.addEventListener('storage', (ev) => {
    if (ev.key !== STORAGE_KEY && ev.key !== null) return;
    onChange(loadState(storage, cs, { moveUnreadable: false }));
  });
}
