// Renders social-card.html to docs/launch/social-card-1200x627.png.
// Run from the project root: node docs/launch/source/render-social.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 627 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(here, 'social-card.html')).href);
  await page.screenshot({ path: path.resolve(here, '..', 'social-card-1200x627.png') });
  console.log('wrote social-card-1200x627.png');
} finally {
  await browser.close();
}
