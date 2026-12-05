// UI copy. The banner, privacy and footer text are Legal's approved wording
// (docs/LEGAL-REVIEW.md). Change them only with Legal's sign-off.

export const APP_VERSION = '0.1.0';

export const BANNER_TEXT =
  'Self-assessment aid only. This is not a compliance determination, audit, certification, or attestation, and it is not endorsed by NIST.';

export const PRIVACY_TEXT =
  "This tool collects no data. Your entries stay in your browser's local storage until you clear them; the hosting provider may keep standard server logs under its own privacy policy.";

export const FOOTER_TEXT =
  'Free, open-source self-check tool. Control summaries are paraphrased from NIST SP 800-53 Rev. 5 and SP 800-82 Rev. 3; read the official publications for authoritative text. Not affiliated with or endorsed by NIST. Provided "as is" without warranty.';

export const CITATION_TEXT =
  'Source: NIST. Controls selected from SP 800-53 Rev. 5 for OT use, with guidance from SP 800-82 Rev. 3 (September 2023). Summaries are paraphrased by this project.';

export const COPY = {
  title: 'OT Security Self-Check',
  subtitle: 'Starter controls selected from SP 800-53 Rev. 5 for OT use',
  skip: 'Skip to checklist',
  exportCsv: 'Export CSV',
  exportJson: 'Export JSON',
  importJson: 'Import JSON',
  clearAll: 'Clear all data',
  saved: 'Saved',
  saving: 'Saving…',
  notSavedFull: 'Not saved: storage is full',
  storageFull: "Your browser's storage is full, so recent changes aren't saved. Export JSON now to keep them.",
  storageUnavailable:
    'This browser is blocking storage. Your answers will be lost when you close the tab. Export JSON to keep them.',
  storageUnreadable:
    "Saved answers in this browser couldn't be read, so the checklist started empty. The old data was kept aside and is removed by Clear all data.",
  framed: 'For your safety, OT Security Self-Check does not run inside another page.',
  framedLink: 'Open OT Security Self-Check in its own tab',
  storageUnreadableOtherTab:
    "Another tab saved answers this tab can't read. They were left as they are, and this tab still shows its own answers. Reload before changing anything here, or your next change will replace them.",
  empty: 'Nothing marked yet. Pick a status for any control to start. Your work saves automatically.',
  noteLabel: 'Note (optional)',
  noteHint: "Don't include passwords, IP addresses or other plant details.",
  orphanHeading: 'Not in this control set',
  orphanBody: "These answers came from a different control set. They're kept but not counted.",
  importTitle: 'Replace your answers?',
  importBody: (n: number, m: number, filename: string) =>
    `This replaces all ${n} answers in this browser with the ${m} in ${filename}. Export first if you want a copy.`,
  importConfirm: 'Replace answers',
  clearTitle: 'Clear all data?',
  clearBody: "This deletes every status and note saved in this browser. It can't be undone.",
  clearConfirm: 'Delete everything',
  cancel: 'Cancel',
  cleared: 'All data cleared.',
  imported: (m: number, k: number) =>
    `Imported ${m} answers.` + (k > 0 ? ` ${k} aren't in this control set and are listed at the bottom.` : ''),
  badJson: "That file isn't valid JSON. Nothing was changed.",
  badSchema: "That file isn't an OT Self-Check export. Nothing was changed.",
  tooBig: 'That file is over 1 MB. Nothing was changed.',
  progress: (done: number, total: number, partial: number, na: number) =>
    `${done} of ${total} done · ${partial} partial · ${na} not applicable`,
  familyProgress: (done: number, total: number) => `${done} of ${total} done`,
};
