import {
  test,
  expect,
  openApp,
  setStatus,
  setNote,
  progressText,
  readStorage,
  downloadText,
  importFile,
  parseCsv,
  CONTROL_COUNT,
} from './fixtures';

const FILENAME = /^ot-selfcheck-\d{4}-\d{2}-\d{2}\.(csv|json)$/;

// Flow 3 (Milestone 2 e2e)
test('export JSON, clear, import through the overwrite confirm: state matches', async ({ page }, testInfo) => {
  await openApp(page);
  await setStatus(page, 'AC-17', 'done');
  await setStatus(page, 'AU-6', 'partial');
  await setStatus(page, 'SC-8', 'na');
  await setNote(page, 'AU-6', 'Logs go to the historian; "weekly" review, not daily.');
  const before = JSON.parse((await readStorage(page))!);

  const { name, text } = await downloadText(page, page.locator('#export-json'), testInfo.outputPath('export.json'));
  expect(name).toMatch(FILENAME);
  expect(name.endsWith('.json')).toBe(true);
  const exported = JSON.parse(text);
  expect(exported.schemaVersion).toBe(1);
  expect(exported.entries).toEqual(before.entries);

  // Clear through the confirm dialog.
  await page.locator('#clear-all').click();
  await page.locator('#dialog-clear').getByRole('button', { name: 'Delete everything' }).click();
  // The dialog's close event is async, so wait for the app to finish clearing.
  await expect(page.locator('#message')).toHaveText('All data cleared.');
  expect(await readStorage(page)).toBeNull();
  await expect(progressText(page)).toHaveText(`0 of ${CONTROL_COUNT} done · 0 partial · 0 not applicable`);

  // Mark one control so the import has something to overwrite.
  await setStatus(page, 'RA-5', 'done');

  await importFile(page, testInfo.outputPath('export.json'));
  const dialog = page.locator('#dialog-import');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading')).toHaveText('Replace your answers?');
  await expect(dialog).toContainText('This replaces all 1 answers in this browser with the 3 in export.json.');
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Replace answers' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#message')).toHaveText('Imported 3 answers.');

  await expect(page.locator('#status-AC-17-done')).toBeChecked();
  await expect(page.locator('#status-AU-6-partial')).toBeChecked();
  await expect(page.locator('#status-SC-8-na')).toBeChecked();
  await expect(page.locator('#status-RA-5-not-started')).toBeChecked();
  await expect(page.locator('#note-AU-6')).toHaveValue('Logs go to the historian; "weekly" review, not daily.');
  await expect(progressText(page)).toHaveText(`1 of ${CONTROL_COUNT} done · 1 partial · 1 not applicable`);

  const after = JSON.parse((await readStorage(page))!);
  expect(after.entries).toEqual(before.entries);

  // And it survives a reload.
  await page.reload();
  await expect(page.locator('#status-AU-6-partial')).toBeChecked();
});

test('cancelling the overwrite confirm leaves state untouched', async ({ page }, testInfo) => {
  await openApp(page);
  await setStatus(page, 'CP-9', 'done');
  await downloadText(page, page.locator('#export-json'), testInfo.outputPath('one.json'));
  await setStatus(page, 'CP-10', 'partial');
  const before = await readStorage(page);

  await importFile(page, testInfo.outputPath('one.json'));
  await page.locator('#dialog-import').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('#dialog-import')).toBeHidden();
  expect(await readStorage(page)).toBe(before);
  await expect(page.locator('#status-CP-10-partial')).toBeChecked();
});

// Flow 4
test('CSV export has the right headers and rows, and escapes formula notes', async ({ page }, testInfo) => {
  await openApp(page);
  await setStatus(page, 'IA-2', 'done');
  await setNote(page, 'IA-2', '=HYPERLINK("http://example.invalid","x")');
  await setStatus(page, 'IA-5', 'partial');
  await setNote(page, 'IA-5', 'Rotate vendor creds, "shared" accounts, then audit');
  await setNote(page, 'CM-8', '+1 spare PLC; @inventory');

  const { name, text } = await downloadText(page, page.locator('#export-csv'), testInfo.outputPath('export.csv'));
  expect(name).toMatch(FILENAME);
  expect(name.endsWith('.csv')).toBe(true);
  expect(text.charCodeAt(0)).toBe(0xfeff); // UTF-8 BOM for Excel.
  expect(text.endsWith('\r\n')).toBe(true);

  const rows = parseCsv(text.slice(1));
  expect(rows[0]).toEqual(['Family', 'Control ID', 'Title', 'Status', 'Note', 'Updated']);
  expect(rows).toHaveLength(1 + CONTROL_COUNT);
  for (const r of rows) expect(r).toHaveLength(6);

  const byId = new Map(rows.slice(1).map((r) => [r[1], r]));
  const ia2 = byId.get('IA-2')!;
  expect(ia2[0]).toBe('Identification and Authentication');
  expect(ia2[3]).toBe('Done');
  // Formula is neutralised with a leading apostrophe, the rest kept intact.
  expect(ia2[4]).toBe(`'=HYPERLINK("http://example.invalid","x")`);
  expect(ia2[4].startsWith('=')).toBe(false);
  expect(ia2[5]).toMatch(/^\d{4}-\d{2}-\d{2}T/);

  expect(byId.get('IA-5')![3]).toBe('Partial');
  expect(byId.get('IA-5')![4]).toBe('Rotate vendor creds, "shared" accounts, then audit');
  expect(byId.get('CM-8')![4]).toBe("'+1 spare PLC; @inventory");
  expect(byId.get('CM-8')![3]).toBe('Not started');
  expect(byId.get('AC-2')![3]).toBe('Not started');
  expect(byId.get('AC-2')![4]).toBe('');

  // Every raw field is quoted, so no cell in the file starts with a formula character.
  for (const line of text.slice(1).split('\r\n').filter(Boolean)) expect(line.startsWith('"')).toBe(true);
});

// Flow 6
test.describe('bad imports show the right error and change nothing', () => {
  const cases = [
    { label: 'malformed JSON', name: 'broken.json', body: () => Buffer.from('{"schemaVersion": 1, "entries": {'), error: "That file isn't valid JSON. Nothing was changed." },
    { label: 'wrong schema', name: 'other.json', body: () => Buffer.from(JSON.stringify({ hello: 'world' })), error: "That file isn't an OT Self-Check export. Nothing was changed." },
    { label: 'over 1 MB', name: 'huge.json', body: () => Buffer.alloc(1024 * 1024 + 1, 0x20), error: 'That file is over 1 MB. Nothing was changed.' },
  ];
  for (const c of cases) {
    test(c.label, async ({ page }) => {
      await openApp(page);
      await setStatus(page, 'SI-2', 'done');
      await setNote(page, 'SI-2', 'Patch window: monthly outage.');
      const before = await readStorage(page);

      await importFile(page, { name: c.name, mimeType: 'application/json', buffer: c.body() });
      const alert = page.locator('#error');
      await expect(alert).toHaveText(c.error);
      await expect(alert).toHaveAttribute('role', 'alert');
      await expect(page.locator('#dialog-import')).toBeHidden();

      expect(await readStorage(page)).toBe(before);
      await expect(page.locator('#status-SI-2-done')).toBeChecked();
      await expect(page.locator('#note-SI-2')).toHaveValue('Patch window: monthly outage.');
      await expect(progressText(page)).toHaveText(`1 of ${CONTROL_COUNT} done · 0 partial · 0 not applicable`);
    });
  }
});
