import { test, expect, openApp, setStatus, setNote, progressText, readStorage, CONTROL_COUNT } from './fixtures';

// Flow 1
test('page loads with the disclaimer banner, privacy note and 21 controls', async ({ page }) => {
  await openApp(page);
  await expect(page).toHaveTitle('OT Security Self-Check');
  await expect(page.locator('h1')).toHaveText('OT Security Self-Check');
  await expect(page.locator('h1')).toHaveCount(1);

  const banner = page.getByRole('note');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('not a compliance determination');
  await expect(banner).toContainText('not endorsed by NIST');

  const privacy = page.locator('p.privacy');
  await expect(privacy).toBeVisible();
  await expect(privacy).toContainText('This tool collects no data.');

  await expect(page.locator('article.control')).toHaveCount(CONTROL_COUNT);
  await expect(page.locator('main section.family h2')).toHaveCount(10);
  await expect(page.locator('fieldset.status')).toHaveCount(CONTROL_COUNT);
  await expect(page.locator('#empty-state')).toBeVisible();
  await expect(progressText(page)).toHaveText(`0 of ${CONTROL_COUNT} done · 0 partial · 0 not applicable`);
  for (const name of ['Export CSV', 'Export JSON', 'Import JSON', 'Clear all data']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  }
});

// Flow 2 (Milestone 1 e2e)
test('statuses and a note persist across reload with correct progress counts', async ({ page }) => {
  await openApp(page);
  await setStatus(page, 'AC-2', 'done');
  await setStatus(page, 'CM-7', 'partial');
  await setStatus(page, 'SI-4', 'na');
  await setNote(page, 'AC-2', 'MFA on all jump hosts; reviewed quarterly.');

  await expect(progressText(page)).toHaveText(`1 of ${CONTROL_COUNT} done · 1 partial · 1 not applicable`);
  await expect(page.locator('#save-status')).toHaveText('Saved');
  await expect(page.locator('#empty-state')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('article.control')).toHaveCount(CONTROL_COUNT);
  await expect(page.locator('#status-AC-2-done')).toBeChecked();
  await expect(page.locator('#status-CM-7-partial')).toBeChecked();
  await expect(page.locator('#status-SI-4-na')).toBeChecked();
  await expect(page.locator('#status-AC-3-not-started')).toBeChecked();
  await expect(page.locator('#note-AC-2')).toHaveValue('MFA on all jump hosts; reviewed quarterly.');

  await expect(progressText(page)).toHaveText(`1 of ${CONTROL_COUNT} done · 1 partial · 1 not applicable`);
  await expect(page.locator('progress#progress')).toHaveAttribute('max', String(CONTROL_COUNT));
  expect(await page.locator('progress#progress').evaluate((p: HTMLProgressElement) => p.value)).toBe(1);
  await expect(page.locator('#family-progress-AC')).toHaveText('1 of 3 done');
  await expect(page.locator('#family-progress-CM')).toHaveText('0 of 3 done');
  await expect(page.locator('#family-progress-SI')).toHaveText('0 of 3 done');

  const saved = JSON.parse((await readStorage(page))!);
  expect(saved.schemaVersion).toBe(1);
  expect(Object.keys(saved.entries).sort()).toEqual(['AC-2', 'CM-7', 'SI-4']);
  expect(saved.entries['AC-2']).toMatchObject({ status: 'done', note: 'MFA on all jump hosts; reviewed quarterly.' });
});

test('a note typed without leaving the field is saved before reload', async ({ page }) => {
  await openApp(page);
  await page.locator('#note-IR-8').fill('Plan tested in tabletop.');
  // No blur: the debounce (500 ms) must flush on its own.
  await expect(page.locator('#save-status')).toHaveText('Saved');
  await page.reload();
  await expect(page.locator('#note-IR-8')).toHaveValue('Plan tested in tabletop.');
});

// Flow 5
test('clear all data removes the localStorage key; cancel keeps everything', async ({ page }) => {
  await openApp(page);
  await setStatus(page, 'PE-3', 'done');
  await setNote(page, 'PE-3', 'Badge readers on all control rooms.');
  expect(await readStorage(page)).not.toBeNull();

  // Cancel first: nothing changes.
  await page.locator('#clear-all').click();
  const dialog = page.locator('#dialog-clear');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading')).toHaveText('Clear all data?');
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#status-PE-3-done')).toBeChecked();
  expect(await readStorage(page)).not.toBeNull();

  // Then confirm.
  await page.locator('#clear-all').click();
  await dialog.getByRole('button', { name: 'Delete everything' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#message')).toHaveText('All data cleared.');
  await expect(page.locator('#status-PE-3-not-started')).toBeChecked();
  await expect(page.locator('#note-PE-3')).toHaveValue('');

  expect(await readStorage(page)).toBeNull();
  const keys = await page.evaluate(() => Object.keys(window.localStorage));
  expect(keys.filter((k) => k.startsWith('otcheck'))).toEqual([]);

  await page.reload();
  await expect(page.locator('#status-PE-3-not-started')).toBeChecked();
  expect(await readStorage(page)).toBeNull();
});

test('two tabs: a change in one shows in the other and is not overwritten', async ({ page, context }) => {
  await openApp(page);
  const other = await context.newPage();
  await openApp(other);

  await setStatus(page, 'CM-2', 'done');
  await expect(other.locator('#status-CM-2-done')).toBeChecked();
  await setStatus(other, 'CM-7', 'partial');
  await expect(page.locator('#status-CM-7-partial')).toBeChecked();

  const saved = JSON.parse((await readStorage(page))!);
  expect(Object.keys(saved.entries).sort()).toEqual(['CM-2', 'CM-7']);

  // Clearing in one tab empties the other.
  await page.locator('#clear-all').click();
  await page.locator('#dialog-clear').getByRole('button', { name: 'Delete everything' }).click();
  await expect(other.locator('#status-CM-2-not-started')).toBeChecked();
  await expect(other.locator('#status-CM-7-not-started')).toBeChecked();
  expect(await readStorage(other)).toBeNull();
  await other.close();
});
