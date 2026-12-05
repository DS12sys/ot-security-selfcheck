import { test, expect, openApp, setStatus, importFile, readStorage, downloadText, progressText, CONTROL_COUNT } from './fixtures';
import type { Page } from '@playwright/test';

async function focusedId(page: Page): Promise<string> {
  return page.evaluate(() => (document.activeElement as HTMLElement | null)?.id ?? '');
}

// Flow 9
test('keyboard only: Tab order, arrow keys change status', async ({ page }) => {
  await openApp(page);
  await page.locator('body').focus();

  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip')).toBeFocused();
  for (const id of ['export-csv', 'export-json', 'import-json', 'clear-all']) {
    await page.keyboard.press('Tab');
    expect(await focusedId(page)).toBe(id);
  }

  // Next stop is the first control's status group (its checked radio), then its note.
  await page.keyboard.press('Tab');
  expect(await focusedId(page)).toBe('status-AC-2-not-started');
  await expect(page.locator('#status-AC-2-not-started')).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#status-AC-2-partial')).toBeChecked();
  await expect(page.locator('#status-AC-2-partial')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#status-AC-2-done')).toBeChecked();
  await expect(progressText(page)).toHaveText(`1 of ${CONTROL_COUNT} done · 0 partial · 0 not applicable`);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#status-AC-2-partial')).toBeChecked();
  await expect(progressText(page)).toHaveText(`0 of ${CONTROL_COUNT} done · 1 partial · 0 not applicable`);

  // One Tab stop per group: Tab leaves the radios for the note.
  await page.keyboard.press('Tab');
  expect(await focusedId(page)).toBe('note-AC-2');
  await page.keyboard.type('Typed with the keyboard.');
  await page.keyboard.press('Tab');
  expect(await focusedId(page)).toBe('status-AC-3-not-started');

  const saved = JSON.parse((await readStorage(page))!);
  expect(saved.entries['AC-2']).toMatchObject({ status: 'partial', note: 'Typed with the keyboard.' });

  // Skip link moves focus to the checklist.
  await page.locator('a.skip').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect(await focusedId(page)).toBe('status-AC-2-partial');
});

test('keyboard only: Esc closes the clear dialog and focus returns to its button', async ({ page }) => {
  await openApp(page);
  await setStatus(page, 'AU-2', 'done');
  const before = await readStorage(page);

  await page.locator('#clear-all').focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#dialog-clear');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  // The modal makes the page inert: Shift+Tab reaches the other dialog button, not the page.
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Delete everything' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#clear-all')).toBeFocused();
  expect(await readStorage(page)).toBe(before);

  // Space opens it again; Enter on the default (Cancel) also cancels.
  await page.keyboard.press('Space');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#clear-all')).toBeFocused();
  expect(await readStorage(page)).toBe(before);
});

test('keyboard only: Esc closes the import dialog and focus returns to its button', async ({ page }, testInfo) => {
  await openApp(page);
  await setStatus(page, 'IR-4', 'done');
  await downloadText(page, page.locator('#export-json'), testInfo.outputPath('k.json'));
  await setStatus(page, 'IR-8', 'partial');
  const before = await readStorage(page);

  await page.locator('#import-json').focus();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
  await chooser.setFiles(testInfo.outputPath('k.json'));
  const dialog = page.locator('#dialog-import');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#import-json')).toBeFocused();
  expect(await readStorage(page)).toBe(before);
  await expect(page.locator('#status-IR-8-partial')).toBeChecked();
});

// Flow 10
async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

for (const width of [375, 320]) {
  test(`no sideways scroll at ${width} px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 812 });
    await openApp(page);
    expect(await horizontalOverflow(page)).toBe(0);

    // Long unbroken content and the orphan section must still wrap.
    const long = 'x'.repeat(400);
    await page.locator('#note-AC-2').fill(long);
    await page.locator('#note-AC-2').blur();
    const state = JSON.parse((await readStorage(page))!);
    state.entries['LONGCONTROLIDENTIFIER-0000000000'] = { status: 'done', note: long, updatedAt: '2026-12-05T00:00:00.000Z' };
    await importFile(page, { name: 'wide.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(state)) });
    await page.locator('#dialog-import').getByRole('button', { name: 'Replace answers' }).click();
    await expect(page.locator('#orphans')).toBeVisible();
    expect(await horizontalOverflow(page)).toBe(0);

    // Open dialogs fit too.
    await page.locator('#clear-all').click();
    await expect(page.locator('#dialog-clear')).toBeVisible();
    const box = await page.locator('#dialog-clear').boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(await horizontalOverflow(page)).toBe(0);
    await page.screenshot({ path: testInfo.outputPath(`layout-${width}.png`), fullPage: false });
  });
}

test('buttons and status options are at least 44 x 44 px', async ({ page }) => {
  await openApp(page);
  const targets = page.locator('.toolbar button, .option label');
  const n = await targets.count();
  expect(n).toBe(4 + CONTROL_COUNT * 4);
  const small: string[] = [];
  for (let i = 0; i < n; i++) {
    const b = await targets.nth(i).boundingBox();
    if (!b || b.width < 44 || b.height < 44) small.push(`${await targets.nth(i).innerText()} ${b?.width}x${b?.height}`);
  }
  expect(small).toEqual([]);
});
