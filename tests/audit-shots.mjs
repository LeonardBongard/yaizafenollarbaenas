#!/usr/bin/env node
// Takes the "before" and "after" photos for the launch list.
//
//   node tests/audit-shots.mjs before [ID ...]   photos of the base version (http://localhost:4180)
//   node tests/audit-shots.mjs after  [ID ...]   photos of the current version (http://localhost:4173)
//
// What to photograph is described per finding in docs/launch-audit/spec.mjs:
//   vp      'phone' | 'desktop' | 'tablet' | 'small' (320 px)
//   path    page, e.g. '/unterricht/'
//   target  selector that is scrolled to the top of the screen
//   mark    selector(s) that get a pink frame, so the photo explains itself
//   steps   async (page) => {...} for clicks and key presses before the photo
//   element true: photograph only `target` instead of the whole screen
//   js      false: JavaScript switched off
//   date    'YYYY-MM-DD': what the visitor's clock says
//   url     full address instead of `path`, for a page outside this project
//   height  viewport height, to show more or less of the page

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { findings } from '../docs/launch-audit/spec.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'docs/launch-audit/img');
const [phase, ...ids] = process.argv.slice(2);
const ORIGIN = { before: 'http://localhost:4180', after: 'http://localhost:4173' }[phase];
if (!ORIGIN) throw new Error('Aufruf: node tests/audit-shots.mjs before|after [ID ...]');

const VIEWPORTS = {
  phone: { width: 375, height: 740 },
  small: { width: 320, height: 640 },
  tablet: { width: 768, height: 900 },
  desktop: { width: 1360, height: 820 },
};
const MARK = '{ outline: 5px solid #FF2E93 !important; outline-offset: 5px !important; }';

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let n = 0;
for (const f of findings) {
  if (ids.length && !ids.includes(f.id)) continue;
  const shot = f[phase];
  if (!shot) continue;
  const vp = { ...VIEWPORTS[shot.vp || 'desktop'] };
  if (shot.height) vp.height = shot.height;
  const context = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: shot.vp === 'desktop' || !shot.vp ? 1 : 2,
    locale: 'de-DE',
    javaScriptEnabled: shot.js !== false,
    bypassCSP: true, // only so the pink frame can be drawn
    permissions: ['clipboard-read', 'clipboard-write'],
    hasTouch: shot.vp === 'phone' || shot.vp === 'small',
  });
  const page = await context.newPage();
  try {
    if (shot.date) await page.clock.setFixedTime(new Date(`${shot.date}T12:00:00`));
    // `url` photographs another site (the old, still public one).
    await page.goto(shot.url || ORIGIN + shot.path, { waitUntil: 'load' });
    if (shot.target) {
      await page.locator(shot.target).first().evaluate((el, offset) => {
        const y = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }, shot.offset ?? 24);
    }
    if (shot.steps) await shot.steps(page);
    if (shot.mark) await page.addStyleTag({ content: `${[].concat(shot.mark).join(', ')} ${MARK}` });
    await page.evaluate(() => Promise.all([...document.images].filter((i) => i.loading !== 'lazy' || i.getBoundingClientRect().top < innerHeight * 2).map((i) => i.decode().catch(() => {}))));
    await page.waitForTimeout(250);
    const file = join(OUT, `${f.id}-${phase}.png`);
    if (shot.element) await page.locator(shot.target).first().screenshot({ path: file });
    else await page.screenshot({ path: file });
    n += 1;
  } catch (e) {
    console.log(`FEHLER ${f.id} ${phase}: ${e.message.split('\n')[0]}`);
  }
  await context.close();
}
await browser.close();
console.log(`${n} Fotos (${phase}) nach docs/launch-audit/img/`);
