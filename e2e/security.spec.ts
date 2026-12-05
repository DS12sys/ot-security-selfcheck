import { test, expect, openApp, setStatus, setNote, importFile, downloadText, readStorage } from './fixtures';

const PAYLOAD = '<img src=x onerror=alert(1)>';

// Flow 7. The shared fixture fails the test if any JS dialog fires.
test('an HTML payload in a note renders as text and runs nothing', async ({ page }) => {
  await openApp(page);
  await setNote(page, 'SC-7', PAYLOAD);
  await page.reload();
  await expect(page.locator('#note-SC-7')).toHaveValue(PAYLOAD);
  await expect(page.locator('img')).toHaveCount(0);

  // Notes for controls outside this set render in a <p>: import one carrying the payload.
  const state = JSON.parse((await readStorage(page))!);
  state.entries['ZZ-99'] = { status: 'partial', note: PAYLOAD, updatedAt: '2026-12-05T00:00:00.000Z' };
  await importFile(page, { name: 'orphan.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(state)) });
  await page.locator('#dialog-import').getByRole('button', { name: 'Replace answers' }).click();

  const orphans = page.locator('#orphans');
  await expect(orphans).toBeVisible();
  await expect(orphans.getByRole('heading', { level: 2 })).toHaveText('Not in this control set');
  await expect(orphans.locator('.orphan-note')).toHaveText(PAYLOAD);
  await expect(page.locator('#message')).toContainText("1 aren't in this control set");
  await expect(page.locator('img')).toHaveCount(0);
  // Give an onerror handler a chance to fire if one had been created.
  await page.waitForTimeout(250);
});

// Flow 8. Every test checks this through the shared fixture; this one drives every feature in one session.
test('a full session makes zero requests to any other origin', async ({ page, baseURL }, testInfo) => {
  const origins = new Set<string>();
  page.context().on('request', (r) => {
    if (!r.url().startsWith('blob:')) origins.add(new URL(r.url()).origin);
  });

  await openApp(page);
  await setStatus(page, 'AC-2', 'done');
  await setNote(page, 'AC-2', 'Reviewed accounts.');
  await downloadText(page, page.locator('#export-csv'), testInfo.outputPath('s.csv'));
  await downloadText(page, page.locator('#export-json'), testInfo.outputPath('s.json'));
  await page.locator('#clear-all').click();
  await page.locator('#dialog-clear').getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.locator('#message')).toHaveText('All data cleared.');
  await setStatus(page, 'AU-2', 'partial');
  await importFile(page, testInfo.outputPath('s.json'));
  await page.locator('#dialog-import').getByRole('button', { name: 'Replace answers' }).click();
  await expect(page.locator('#message')).toHaveText('Imported 1 answers.');
  await page.reload();
  await page.waitForLoadState('networkidle');

  expect([...origins]).toEqual([new URL(baseURL!).origin]);

  // The browser's own record agrees: no resource came from elsewhere.
  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name));
  for (const r of resources) expect(new URL(r).origin).toBe(new URL(baseURL!).origin);
});

test('production build ships the CSP that blocks outbound connections', async ({ page }) => {
  await openApp(page);
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'none'");
});

// Clickjacking. GitHub Pages can't send frame-ancestors, so the app refuses to render inside a frame.
test('inside a frame the app shows only a notice with a link to open it in its own tab', async ({ page, baseURL }) => {
  const appUrl = new URL('./', baseURL).href; // works with and without a subpath base
  await page.setContent(`<iframe id="host" src="${appUrl}" width="800" height="600"></iframe>`);
  const frame = page.frameLocator('#host');
  const link = frame.getByRole('link', { name: 'Open OT Security Self-Check in its own tab' });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(frame.locator('article.control')).toHaveCount(0);
  await expect(frame.locator('button, input, textarea')).toHaveCount(0);

  const [popup] = await Promise.all([page.context().waitForEvent('page'), link.click()]);
  await expect(popup).toHaveURL(appUrl);
  await expect(popup.locator('article.control')).toHaveCount(21);
});

// Subpath hosting (GitHub Pages project site). Under `npm run test:e2e` the base is '/';
// under `npm run test:e2e:pages` it is '/ot-security-selfcheck/'.
test('the favicon, script and stylesheet all load from under the base path', async ({ page, baseURL, request }) => {
  const base = new URL('./', baseURL);
  await openApp(page);
  const urls = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement | HTMLScriptElement>('link[href], script[src]')].map((e) =>
      e instanceof HTMLLinkElement ? e.href : e.src,
    ),
  );
  expect(urls.some((u) => u.endsWith('/favicon.svg'))).toBe(true);
  expect(urls.length).toBeGreaterThanOrEqual(3);
  for (const u of urls) {
    expect(u.startsWith(base.href), `${u} is under ${base.href}`).toBe(true);
    const res = await request.get(u);
    expect(res.status(), u).toBe(200);
  }
});
