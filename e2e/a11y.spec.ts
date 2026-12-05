import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, openApp, setStatus, setNote } from './fixtures';

const WCAG_21_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_21_AA);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  // Readable summary in the report if anything fails.
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }));
  return { results, summary };
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe WCAG 2.1 AA (${scheme})`, () => {
    test.use({ colorScheme: scheme });

    test('loaded page, with every status shown checked', async ({ page }) => {
      await openApp(page);
      // Exercise each checked style so contrast of all four states is scanned.
      await setStatus(page, 'AC-2', 'done');
      await setStatus(page, 'AC-3', 'partial');
      await setStatus(page, 'AC-17', 'na');
      await setNote(page, 'AC-2', 'Reviewed.');
      const { results, summary } = await scan(page);
      expect(results.passes.length).toBeGreaterThan(0);
      expect(summary).toEqual([]);
    });

    test('open clear dialog', async ({ page }) => {
      await openApp(page);
      await page.locator('#clear-all').click();
      await expect(page.locator('#dialog-clear')).toBeVisible();
      const { summary } = await scan(page, '#dialog-clear');
      expect(summary).toEqual([]);
    });

    test('error alert after a bad import', async ({ page }) => {
      await openApp(page);
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#import-json').click()]);
      await chooser.setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('nope') });
      await expect(page.locator('#error')).not.toBeEmpty();
      const { summary } = await scan(page);
      expect(summary).toEqual([]);
    });
  });
}
