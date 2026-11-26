#!/usr/bin/env node
// Photos for docs/mobil/board.html: the same phone situations on two versions
// of the site, e.g. the published one ("vorher") and the local build ("nachher").
//   node tests/mobil-board-shots.mjs vorher https://… ; node tests/mobil-board-shots.mjs nachher http://localhost:4173
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [, , name, origin] = process.argv;
const OUT = 'docs/mobil/img';
const W = 390;
const H = 844;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'de-DE' });
const page = await context.newPage();
const shot = (file, opts = {}) => page.screenshot({ path: join(OUT, `${name}-${file}.jpg`), type: 'jpeg', quality: 82, ...opts });
const pictures = () => page.evaluate(() => Promise.all([...document.querySelectorAll('img')].filter((i) => !i.closest('dialog')).map((i) => {
  i.loading = 'eager';
  return Promise.race([i.decode().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
})));
const open = async (path) => { await page.goto(`${origin}/${path}`, { waitUntil: 'load' }); await pictures(); };
const to = async (selector, offset = 70) => {
  await page.evaluate(([s, o]) => window.scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - o, behavior: 'instant' }), [selector, offset]);
  await page.waitForTimeout(250);
};
const lengths = {};

// Whole pages, to compare their length.
for (const path of ['', 'termine/', 'musikvermittlung/', 'unterricht/', 'floete/', 'projekte/', 'lieder/', 'ueber-mich/', 'kontakt/']) {
  await open(path);
  const key = path.replace(/\/$/, '') || 'start';
  lengths[key] = +(await page.evaluate((h) => document.documentElement.scrollHeight / h, H)).toFixed(1);
  if (['floete', 'musikvermittlung', 'projekte'].includes(key)) await shot(`seite-${key}`, { fullPage: true });
}
writeFileSync(join(OUT, `${name}-laengen.json`), JSON.stringify(lengths));

// Flöte: the gallery, at the start and two pictures further.
await open('floete/');
await to('.cards', 150);
await shot('galerie-1');
const row = page.locator('.swipe-row');
if (await row.count()) {
  await row.evaluate((r) => r.scrollTo({ left: 2 * (r.children[1].offsetLeft - r.children[0].offsetLeft), behavior: 'instant' }));
  await page.waitForTimeout(500);
  await shot('galerie-3');
}

// A picture opened large; then halfway between two pictures.
await page.locator('a[data-zoom]').nth(2).tap();
await page.waitForFunction(() => { const i = document.querySelector('.lightbox-slide[data-current] img') || document.querySelector('dialog.lightbox img'); return i && i.naturalWidth > 0; });
await page.waitForTimeout(400);
await shot('gross');
const reel = page.locator('.lightbox-track');
if (await reel.count()) {
  await page.waitForFunction(() => document.querySelectorAll('.lightbox-slide img[src]').length >= 3 && [...document.querySelectorAll('.lightbox-slide img[src]')].every((i) => i.naturalWidth > 0));
  await reel.evaluate((t) => { t.style.scrollSnapType = 'none'; t.scrollLeft = 2.45 * t.clientWidth; });
  await page.waitForTimeout(300);
  await shot('gross-wischen');
}

// Dates on the start page.
await open('');
await to('.termine', 70);
await shot('termine');

// Projekte and the small pictures on Unterricht.
await open('projekte/');
await to('.cards', 80);
await shot('projekte');
await open('unterricht/');
await to('.thumbs', 130);
await shot('unterricht');

await browser.close();
console.log(name, JSON.stringify(lengths));
