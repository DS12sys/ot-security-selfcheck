// Takes the README screenshots from the local preview build.
// Run from the project root after `npm run build` and
// `npx vite preview --port 4399 --strictPort --bypass-lock`:
//   node docs/launch/source/screenshots.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL = process.env.SHOT_URL ?? 'http://localhost:4399/';

// Six controls, mixed statuses. Notes are harmless examples only.
const MARKS = [
  ['AC-2', 'done', 'Reviewed firewall rules quarterly'],
  ['AC-3', 'partial', 'Role list drafted, not yet applied to HMIs'],
  ['AC-17', 'done', ''],
  ['AU-2', 'partial', ''],
  ['AU-6', 'na', ''],
  ['CM-2', 'done', 'Baseline documented for the main line'],
];

const SIZES = [
  { name: 'screenshot-desktop-1280x800.png', width: 1280, height: 800, isMobile: false },
  { name: 'screenshot-mobile-375x812.png', width: 375, height: 812, isMobile: true },
];

const browser = await chromium.launch();
try {
  for (const s of SIZES) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      deviceScaleFactor: 1,
      isMobile: s.isMobile,
      hasTouch: s.isMobile,
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.goto(URL);
    await page.locator('article.control').first().waitFor();
    for (const [id, status, note] of MARKS) {
      await page.locator(`label[for="status-${id}-${status}"]`).click();
      if (note) {
        const ta = page.locator(`#note-${id}`);
        await ta.fill(note);
        await ta.blur();
      }
    }
    await page.locator('#save-status').filter({ hasText: 'Saved' }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.screenshot({ path: path.join(OUT, s.name) });
    console.log('wrote', s.name, await page.locator('#progress-text').textContent());
    await ctx.close();
  }
} finally {
  await browser.close();
}
