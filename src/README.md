# How the code is organized

Start with `main.ts`. It loads the styles and shows a screen.

| Folder or file | What's in it |
|---|---|
| `pages/` | One file per screen. `ChecklistPage.ts` is the checklist. `FramedPage.ts` is the notice shown if another website tries to embed this one. |
| `components/` | Pieces the screens are built from: a control card, the progress summary, the confirm pop-up, the footer. `el.ts` is the helper that makes HTML elements safely. |
| `data/` | Saving and loading: browser storage, CSV and JSON export, reading an import file, checking saved data, and the list of NIST controls (`controls.*.json`). |
| `styles/` | The look, one stylesheet per part of the page. `main.ts` loads them in order. |
| `state.ts` | The rules for changing answers (set a status, set a note, import, clear) and counting progress. |
| `types.ts` | The shapes of the data: what a control, an answer and a saved file look like. |
| `copy.ts` | Every piece of text the user sees, in one place. |

House rules: one job per file, no file over 300 lines, and check whether something already exists before adding it.
