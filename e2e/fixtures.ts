import { test as base, expect, type Page, type Locator } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export const STORAGE_KEY = 'otcheck:v1';
export const CONTROL_COUNT = 21;

/**
 * Shared fixture. For every test it:
 * - records every request that leaves the preview server's origin (flow 8),
 * - fails on any JS dialog (alert/confirm/prompt), which would mean injected script ran,
 * - fails on uncaught page errors and CSP violations.
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL!).origin;
      const foreign: string[] = [];
      const dialogs: string[] = [];
      const pageErrors: string[] = [];
      const cspViolations: string[] = [];

      page.context().on('request', (req) => {
        const url = req.url();
        // blob: and data: URLs are in-page (export downloads); they never hit the network.
        if (url.startsWith('blob:') || url.startsWith('data:') || url === 'about:blank') return;
        if (new URL(url).origin !== origin) foreign.push(url);
      });
      page.on('dialog', async (d) => {
        dialogs.push(`${d.type()}: ${d.message()}`);
        await d.dismiss();
      });
      page.on('pageerror', (e) => pageErrors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) cspViolations.push(m.text());
      });

      await use();

      expect(foreign, 'requests to other origins').toEqual([]);
      expect(dialogs, 'JS dialogs fired').toEqual([]);
      expect(pageErrors, 'uncaught page errors').toEqual([]);
      expect(cspViolations, 'CSP violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function openApp(page: Page): Promise<void> {
  // Relative, so it stays under a subpath baseURL (GitHub Pages build).
  await page.goto('./');
  await expect(page.locator('article.control')).toHaveCount(CONTROL_COUNT);
}

/** Clicks the visible label for a status, the way a person would. */
export async function setStatus(page: Page, id: string, status: 'not-started' | 'partial' | 'done' | 'na'): Promise<void> {
  await page.locator(`label[for="status-${id}-${status}"]`).click();
  await expect(page.locator(`#status-${id}-${status}`)).toBeChecked();
}

/** Types a note and blurs the field so the debounced save flushes. */
export async function setNote(page: Page, id: string, note: string): Promise<void> {
  const ta = page.locator(`#note-${id}`);
  await ta.fill(note);
  await ta.blur();
}

export function progressText(page: Page): Locator {
  return page.locator('#progress-text');
}

export async function readStorage(page: Page): Promise<string | null> {
  return page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
}

/** Saves a download into the test's output dir and returns its text. */
export async function downloadText(page: Page, trigger: Locator, outPath: string): Promise<{ name: string; text: string }> {
  const [dl] = await Promise.all([page.waitForEvent('download'), trigger.click()]);
  await dl.saveAs(outPath);
  return { name: dl.suggestedFilename(), text: await readFile(outPath, 'utf8') };
}

/** Picks a file through the Import JSON button's hidden input. */
export async function importFile(page: Page, file: { name: string; mimeType: string; buffer: Buffer } | string): Promise<void> {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#import-json').click()]);
  await chooser.setFiles(file);
}

/** Minimal RFC 4180 parser (quoted fields, doubled quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else field += ch;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
