#!/usr/bin/env node
// Phone photos of every page, whole page top to bottom, plus measurements:
// how long each page is in screens and how many pictures it stacks.
//   node tests/mobil-shots.mjs http://localhost:4173 tests/.out/mobil/vorher
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [, , origin = 'http://localhost:4173', out = 'tests/.out/mobil/vorher'] = process.argv;
const PAGES = ['', 'termine/', 'musikvermittlung/', 'unterricht/', 'floete/', 'projekte/', 'lieder/', 'ueber-mich/', 'kontakt/'];
const W = 390;
const H = 844;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const rows = [];
for (const path of PAGES) {
  const page = await context.newPage();
  await page.goto(`${origin}/${path}`, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.querySelectorAll('img')].filter((i) => !i.closest('dialog')).map((i) => {
    i.loading = 'eager';
    return Promise.race([i.decode().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  })));
  const name = path.replace(/\/$/, '') || 'start';
  const m = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    pictures: document.querySelectorAll('main picture').length,
    small: [...document.querySelectorAll('a, button, input, select, textarea')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44) && !el.closest('.vh') && getComputedStyle(el).display !== 'inline';
    }).length,
  }));
  rows.push({ page: name, screens: +(m.height / H).toFixed(1), ...m });
  await page.screenshot({ path: join(out, `${name}.jpg`), fullPage: true, type: 'jpeg', quality: 80 });
  await page.close();
}
await browser.close();
writeFileSync(join(out, 'masse.json'), JSON.stringify(rows, null, 1));
console.table(rows);
