#!/usr/bin/env node
// "Does everything a visitor can press lead somewhere?" Clicks through the
// served site and reports every link and button that does not do what it says:
//
//   links     internal ones answer, files download, calendar and mail links are
//             well-formed and (for the calendar) reach a real calendar on THIS host
//   buttons   every button changes something on the page when pressed
//   outside   links to other sites answer (skip with --offline)
//
// Usage: node tests/check-controls.mjs [http://localhost:4173] [--offline]

import { chromium } from 'playwright-core';

const ORIGIN = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:4173';
const offline = process.argv.includes('--offline');
const PAGES = ['', 'termine/', 'kontakt/', 'musikvermittlung/', 'unterricht/', 'floete/', 'projekte/', 'lieder/', 'ueber-mich/', 'impressum/', 'datenschutz/', 'gibt-es-nicht/'];

const problems = [];
const seen = { internal: new Set(), external: new Set(), mailto: 0, webcal: 0, download: 0, buttons: 0 };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', permissions: ['clipboard-read', 'clipboard-write'] });

for (const path of PAGES) {
  const page = await context.newPage();
  const failed = [];
  page.on('response', (r) => r.status() >= 400 && r.url() !== `${ORIGIN}/${path}` && failed.push(`${r.status()} ${r.url()}`));
  await page.goto(`${ORIGIN}/${path}`);
  await page.waitForLoadState('networkidle');
  for (const f of failed) problems.push(`/${path}: lädt nicht: ${f}`);
  if (path === 'gibt-es-nicht/' && !(await page.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Figtree')))) problems.push('/404: Fehlerseite ohne Gestaltung');

  const links = await page.locator('a[href]').evaluateAll((els) => els.map((a) => ({ href: a.href, raw: a.getAttribute('href'), text: a.textContent.trim().slice(0, 40), download: a.hasAttribute('download'), visible: a.getClientRects().length > 0 })));
  for (const l of links) {
    const where = `/${path} „${l.text}“`;
    if (l.raw.startsWith('mailto:')) {
      seen.mailto += 1;
      if (!/^mailto:[^@\s]+@[^@\s]+\.[a-z]+(\?.*)?$/.test(l.raw)) problems.push(`${where}: Mail-Link ist kaputt (${l.raw})`);
    } else if (l.href.startsWith('webcal:')) {
      seen.webcal += 1;
      const http = l.href.replace('webcal:', `${new URL(ORIGIN).protocol}`);
      if (new URL(http).host !== new URL(ORIGIN).host) problems.push(`${where}: Kalender-Abo zeigt auf einen anderen Ort (${l.href})`);
      else {
        const r = await page.request.get(http);
        if (!r.ok() || !/BEGIN:VCALENDAR/.test(await r.text())) problems.push(`${where}: unter ${http} liegt kein Kalender`);
      }
    } else if (l.href.startsWith(ORIGIN)) {
      const url = l.href.split('#')[0];
      // (a link on the error page back to itself is not a finding)
      if (!seen.internal.has(url) && url !== page.url().split('#')[0]) {
        seen.internal.add(url);
        const r = await page.request.get(url);
        if (!r.ok()) problems.push(`${where}: ${r.status()} bei ${url}`);
      }
      if (l.download) seen.download += 1;
      const hash = l.href.split('#')[1];
      if (hash && l.href.split('#')[0] === page.url().split('#')[0] && !(await page.locator(`[id="${hash}"]`).count())) problems.push(`${where}: Sprungziel #${hash} fehlt`);
    } else if (/^https:/.test(l.href)) {
      seen.external.add(l.href.split('&')[0]);
    } else problems.push(`${where}: unbekannte Art von Link (${l.raw})`);
  }

  // Every visible button must change something: the page, the clipboard, the sound, a dialog.
  const buttons = page.locator('button:visible');
  for (let i = 0; i < (await buttons.count()); i += 1) {
    const b = buttons.nth(i);
    const label = ((await b.getAttribute('aria-label')) || (await b.textContent())).trim().slice(0, 40);
    if ((await b.getAttribute('type')) === 'submit') continue; // forms are covered by check-functions
    seen.buttons += 1;
    const state = () => page.evaluate(() => document.body.innerHTML.length + '|' + [...document.querySelectorAll('audio')].map((a) => a.paused).join() + '|' + document.querySelectorAll('[hidden]').length + '|' + [...document.querySelectorAll('[aria-expanded],[aria-label]')].map((e) => e.getAttribute('aria-expanded') + e.getAttribute('aria-label')).join());
    const before = await state();
    await b.click();
    await page.waitForTimeout(350);
    if ((await state()) === before) problems.push(`/${path} Knopf „${label}“: Drücken ändert nichts`);
    await b.click().catch(() => {}); // put it back (pause, close)
    await page.waitForTimeout(150);
  }
  await page.close();
}

if (!offline) {
  for (const url of seen.external) {
    const r = await context.request.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' } }).catch((e) => ({ ok: () => false, status: () => e.message.split('\n')[0] }));
    if (!r.ok()) problems.push(`Link nach draußen antwortet nicht: ${r.status()} ${url}`);
  }
}
await browser.close();

console.log(`${PAGES.length} Seiten · ${seen.internal.size} eigene Ziele · ${seen.external.size} fremde Ziele${offline ? ' (nicht geprüft)' : ''} · ${seen.mailto} Mail-Links · ${seen.webcal} Kalender-Abo · ${seen.download} Downloads · ${seen.buttons} Knöpfe gedrückt`);
if (problems.length) {
  console.log(problems.map((p) => `  ✗  ${p}`).join('\n'));
  process.exit(1);
}
console.log('Alles, was man drücken kann, führt irgendwohin.');
