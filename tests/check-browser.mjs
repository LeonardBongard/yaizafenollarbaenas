#!/usr/bin/env node
// Opens every page of dist/ in a real browser at phone, tablet and desktop
// width and checks what only a browser can tell:
//
//   - accessibility rules (axe-core, WCAG 2.2 A + AA)
//   - nothing is loaded from another host, no failed requests, no console errors
//   - the Content Security Policy blocks nothing the page needs
//   - no horizontal scrolling, every image loads
//   - touch targets are at least 24 x 24 CSS px (WCAG 2.5.8)
//   - keyboard: skip link, menu button, enlarged pictures (open, arrows, Esc, focus returns)
//   - past dates disappear without a rebuild
//
// Full-page screenshots go to tests/.out/shots/. Usage: node tests/check-browser.mjs

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SHOTS = join(ROOT, 'tests/.out/shots');
const PORT = 4179;
const ORIGIN = `http://localhost:${PORT}`;
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const PAGES = ['', 'termine/', 'kontakt/', 'musikvermittlung/', 'unterricht/', 'floete/', 'projekte/', 'lieder/', 'ueber-mich/', 'impressum/', 'datenschutz/'];
const VIEWPORTS = [
  { name: 'small', width: 320, height: 640 }, // WCAG 1.4.10 reflow
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1360, height: 900 },
];
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const noShots = process.argv.includes('--no-shots');

const problems = [];
const fail = (where, what) => {
  problems.push(`${where}: ${what}`);
  console.log(`  FEHLER  ${where}: ${what}`);
};

const server = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env: { ...process.env, PORT: String(PORT) } });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes('Vorschau') && resolve());
  server.on('error', reject);
  setTimeout(() => reject(new Error('Server startet nicht')), 8000);
});

const browser = await chromium.launch();
mkdirSync(SHOTS, { recursive: true });

async function loadAll(page) {
  // Scroll through the page so lazy images load, then wait for all of them.
  await page.evaluate(async () => {
    // 'instant' because the site scrolls smoothly, which would never arrive.
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
    // On a phone some pictures lie further along a row that is swiped sideways.
    for (const row of document.querySelectorAll('.swipe-row')) {
      if (row.scrollWidth <= row.clientWidth) continue;
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
      for (let x = 0; x < row.scrollWidth; x += 250) {
        row.scrollTo({ left: x, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 40));
      }
      row.scrollTo({ left: 0, behavior: 'instant' });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const loaded = (i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); });
    await Promise.all([...document.images].map((i) => (i.complete ? null : loaded(i))));
    await document.fonts.ready;
  });
}

try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, locale: 'de-DE' });
    for (const path of PAGES) {
      if (only && only !== path && !(only === 'home' && path === '')) continue;
      const where = `${vp.name} /${path}`;
      const page = await context.newPage();
      page.on('console', (m) => m.type() === 'error' && fail(where, `Konsole: ${m.text()}`));
      page.on('pageerror', (e) => fail(where, `Skriptfehler: ${e.message}`));
      page.on('requestfailed', (r) => fail(where, `Anfrage fehlgeschlagen: ${r.url()}`));
      page.on('request', (r) => {
        if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:')) fail(where, `fremder Host: ${r.url()}`);
      });
      page.on('response', (r) => r.status() >= 400 && fail(where, `HTTP ${r.status()}: ${r.url()}`));

      await page.goto(`${ORIGIN}/${path}`, { waitUntil: 'load' });
      await loadAll(page);

      const facts = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // (the enlarged-picture dialog holds an empty <img> until it opens)
        broken: [...document.images].filter((i) => !i.naturalWidth && !i.closest('dialog')).map((i) => i.currentSrc || i.src),
        fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
        smallTargets: [...document.querySelectorAll('a, button, audio')]
          .filter((el) => el.offsetParent !== null)
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          // Links inside running text are exempt (WCAG 2.5.8 "inline").
          .filter(({ el, r }) => (r.width < 24 || r.height < 24) && getComputedStyle(el).display !== 'inline')
          .map(({ el, r }) => `${el.textContent.trim().slice(0, 30)} (${Math.round(r.width)}x${Math.round(r.height)})`),
      }));
      if (facts.overflow > 0) fail(where, `Seite ist ${facts.overflow}px breiter als der Bildschirm`);
      if (facts.broken.length) fail(where, `Bilder laden nicht: ${facts.broken.join(', ')}`);
      if (!facts.fonts.includes('Figtree') || !facts.fonts.includes('Bricolage Grotesque')) fail(where, `Schriften fehlen (geladen: ${[...new Set(facts.fonts)].join(', ') || 'keine'})`);
      if (facts.smallTargets.length) fail(where, `zu kleine Klickflächen: ${facts.smallTargets.join('; ')}`);

      await page.evaluate(axeSource);
      const axe = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      for (const v of axe.violations) fail(where, `axe ${v.id} (${v.impact}): ${v.help} — ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);

      if (!noShots) await page.screenshot({ path: join(SHOTS, `${vp.name}-${path.replace(/\//g, '') || 'start'}.png`), fullPage: true });
      console.log(`ok      ${where}  (${axe.passes.length} axe-Regeln bestanden)`);
      await page.close();
    }
    await context.close();
  }

  // ---- interaction: keyboard, menu, enlarged pictures
  if (!only) {
    const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'de-DE' });
    let page = await phone.newPage();
    await page.goto(`${ORIGIN}/`);
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement.className)) !== 'skip') fail('Tastatur', 'erster Tab landet nicht auf „Zum Inhalt springen“');
    await page.keyboard.press('Enter');
    if ((await page.evaluate(() => document.activeElement.id)) !== 'inhalt') fail('Tastatur', 'Sprunglink setzt den Fokus nicht auf den Inhalt');

    const navVisible = () => page.locator('#hauptnavigation').isVisible();
    if (await navVisible()) fail('Menü', 'ist auf dem Handy von Anfang an offen');
    await page.locator('[data-nav-toggle]').click();
    if (!(await navVisible())) fail('Menü', 'öffnet sich nicht');
    if ((await page.locator('[data-nav-toggle]').getAttribute('aria-expanded')) !== 'true') fail('Menü', 'aria-expanded wird nicht gesetzt');
    if (!noShots) await page.screenshot({ path: join(SHOTS, 'phone-menu-offen.png') });
    await page.keyboard.press('Escape');
    if (await navVisible()) fail('Menü', 'schließt nicht mit Escape');
    await page.close();
    await phone.close();

    const desk = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: 'de-DE' });
    page = await desk.newPage();
    await page.goto(`${ORIGIN}/floete/`);
    const first = page.locator('a[data-zoom]').first();
    await first.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('dialog.lightbox');
    if (!(await dialog.evaluate((d) => d.open))) fail('Bild groß', 'öffnet sich nicht mit Enter');
    const shown = '.lightbox-slide[data-current] img';
    await page.waitForFunction((sel) => document.querySelector(sel).naturalWidth > 0, shown);
    const before = await dialog.locator(shown).getAttribute('src');
    await page.keyboard.press('ArrowRight');
    if ((await dialog.locator(shown).getAttribute('src')) === before) fail('Bild groß', 'Pfeiltaste wechselt das Bild nicht');
    await page.waitForFunction((sel) => document.querySelector(sel).naturalWidth > 0, shown);
    // the row of pictures has arrived at the second one
    await page.waitForFunction(() => { const t = document.querySelector('.lightbox-track'); return Math.abs(t.scrollLeft - t.clientWidth) < 2; }, null, { timeout: 5000 }).catch(() => fail('Bild groß', 'das zweite Bild kommt nicht ins Bild'));
    await page.evaluate(axeSource);
    const axe = await page.evaluate(() => window.axe.run(document.querySelector('dialog.lightbox'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
    for (const v of axe.violations) fail('Bild groß', `axe ${v.id}: ${v.help}`);
    if (!noShots) await page.screenshot({ path: join(SHOTS, 'desktop-bild-gross.png') });
    await page.keyboard.press('Escape');
    if (await dialog.evaluate((d) => d.open)) fail('Bild groß', 'schließt nicht mit Escape');
    if (!(await first.evaluate((el) => el === document.activeElement))) fail('Bild groß', 'Fokus kehrt nicht zum Bild zurück');
    await page.close();

    // ---- dates: a visitor in the far future sees no past dates, but a hint
    page = await desk.newPage();
    await page.clock.setFixedTime(new Date('2027-02-01T12:00:00'));
    await page.goto(`${ORIGIN}/`);
    // Count what a visitor can see, not what carries the attribute.
    const seen = () => page.locator('[data-termine] li').evaluateAll((els) => els.filter((el) => el.getClientRects().length > 0).length);
    const visible = await seen();
    const all = await page.locator('[data-termine] li').count();
    if (!(visible > 0 && visible < all)) fail('Termine', `am 1.2.2027 sollten einige, aber nicht alle Termine sichtbar sein (${visible} von ${all})`);
    await page.clock.setFixedTime(new Date('2030-01-01T12:00:00'));
    await page.reload();
    if ((await seen()) !== 0) fail('Termine', '2030 sind noch Termine sichtbar');
    if (!(await page.locator('[data-termine-empty]').isVisible())) fail('Termine', 'Hinweis „keine Termine“ fehlt');
    await page.close();
    await desk.close();
    console.log('ok      Tastatur, Menü, Bild groß, Termine');
  }
} finally {
  await browser.close();
  server.kill();
}

if (problems.length) {
  console.log(`\n${problems.length} Problem(e).`);
  process.exit(1);
}
console.log('\nAlle Browser-Prüfungen bestanden.');
