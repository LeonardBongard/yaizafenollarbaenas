#!/usr/bin/env node
// Vorschaubild für geteilte Links (WhatsApp, Instagram, Mail): Foto und Name,
// 1200 × 630. Nach einem neuen Hauptfoto neu erzeugen: node scripts/og.mjs
// (braucht das Chromium der Tests).

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { site } from '../src/data/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const url = (p) => pathToFileURL(join(ROOT, p)).href;
const [first, ...rest] = site.name.split(' ');
const last = rest.pop();

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url(${url('public/fonts/bricolage-grotesque-latin-opsz-normal.woff2')}) format("woff2"); }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; display: grid; grid-template-columns: 1fr 500px; background: #F5F3F6; color: #1E1522; font-family: "Bricolage Grotesque", Arial, sans-serif; }
.text { padding: 64px 40px 60px 64px; display: flex; flex-direction: column; justify-content: flex-end; gap: 26px; }
h1 { font-size: 112px; line-height: 0.9; font-weight: 800; letter-spacing: -0.035em; }
h1 span { color: #B3124C; }
p { font-size: 31px; font-weight: 600; }
p i { font-style: normal; color: #B3124C; padding: 0 8px; }
img { width: 500px; height: 630px; object-fit: cover; object-position: 62% 30%; display: block; }
</style><body><div class="text"><h1>${first}<br>${rest.join(' ')}<br><span>${last}</span></h1><p>${site.roles.join('<i>/</i>')}</p></div><img src="${url('assets-src/photos/hero-floete-mikrofon.jpg')}"></body>`;

const tmp = join(ROOT, 'tests/.out/og.html');
writeFileSync(tmp, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(tmp).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(ROOT, 'public/img/og.jpg'), type: 'jpeg', quality: 86 });
await browser.close();
console.log('public/img/og.jpg');
