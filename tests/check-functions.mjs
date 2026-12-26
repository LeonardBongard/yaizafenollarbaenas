#!/usr/bin/env node
// Proves that the functions of the site really work, in a real browser and
// against a stand-in for the outside services:
//
//   Hörbeispiele   the button starts the sound, a second one stops the first
//   Kontakt        the form sends name, mail, topic and message; a bot that
//                  fills the trap field sends nothing; "Adresse kopieren" copies
//   Statistik      every page view and every counted action reaches the
//                  counter; nothing is sent for visitors who opt out
//   Termine        calendar files are valid; the command-line tool adds, moves
//                  and cancels dates and refuses nonsense
//
// The site is built a second time into tests/.out/dist-fn with a counter and a
// form address that point to a small local server. Usage: node tests/check-functions.mjs

import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { upcoming } from '../src/lib/termine.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = 'tests/.out/dist-fn';
const SITE = 4181;
const SERVICE = 4182;
const ORIGIN = `http://localhost:${SITE}`;

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? '  ✓' : '  ✗'}  ${name}${ok || !detail ? '' : `\n       ${detail}`}`);
};

// ---- stand-in for counter and form service
const hits = [];
const mails = [];
const service = createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type, Accept', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    if (url.pathname === '/count') hits.push(Object.fromEntries(url.searchParams));
    if (url.pathname === '/form') mails.push(Object.fromEntries(new URLSearchParams(body)));
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end('{"ok":true}');
  });
  return undefined;
}).listen(SERVICE, '127.0.0.1');

const env = { ...process.env, DIST: OUT, PORT: String(SITE), ANALYTICS_ENDPOINT: `http://localhost:${SERVICE}/count`, FORM_ENDPOINT: `http://localhost:${SERVICE}/form` };
execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { env, stdio: 'ignore' });
const server = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env });
await new Promise((resolve) => server.stdout.on('data', (d) => String(d).includes('Vorschau') && resolve()));

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const settle = (page) => page.waitForTimeout(300);

try {
  const context = await browser.newContext({ locale: 'de-DE', viewport: { width: 1200, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const cspErrors = [];
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && cspErrors.push(m.text()));

  console.log('Hörbeispiele');
  await page.goto(`${ORIGIN}/lieder/`);
  const players = page.locator('[data-player]');
  check('drei Player, der eigene Knopf ersetzt den Browser-Player', (await players.count()) === 3 && (await page.locator('audio[controls]').count()) === 0);
  const muell = players.filter({ hasText: 'Das Müllmonster' });
  const seconds = (player) => player.locator('audio').evaluate((a) => new Promise((r) => { if (a.duration > 0) return r(a.duration); a.addEventListener('loadedmetadata', () => r(a.duration)); a.preload = 'metadata'; a.load(); setTimeout(() => r(-1), 8000); }));
  const muellLength = await seconds(muell);
  check('„Das Müllmonster“ ist eine echte Aufnahme: 45 Sekunden plus Ausblenden', /^Hörbeispiel/.test((await muell.locator('.song-meta').innerText()).trim()) && /das-muellmonster\.mp3$/.test(await muell.locator('audio').getAttribute('src')) && muellLength >= 45.5 && muellLength <= 47.5, String(muellLength));
  const real = players.filter({ hasText: 'Strengthening Families' });
  check('das Medley aus „Strengthening Families“ ist da, als echte Aufnahme (nicht als Beispielton)', (await real.count()) === 1 && /^Medley aus/.test((await real.locator('strong').innerText()).trim()) && /^Hörbeispiel/.test((await real.locator('.song-meta').innerText()).trim()) && /strengthening-families\.mp3$/.test(await real.locator('audio').getAttribute('src')));
  const length = await real.locator('audio').evaluate((a) => new Promise((r) => { if (a.duration > 0) return r(a.duration); a.addEventListener('loadedmetadata', () => r(a.duration)); a.preload = 'metadata'; a.load(); setTimeout(() => r(-1), 8000); }));
  check('zwei Ausschnitte, beide ausgeblendet (8 und 15 Sekunden Musik): zusammen 27,5 Sekunden', length >= 26.5 && length <= 28.5, String(length));
  await players.nth(0).locator('[data-play]').click();
  await page.waitForFunction(() => document.querySelector('[data-player] audio').currentTime > 0.2, null, { timeout: 8000 }).catch(() => {});
  const first = await players.nth(0).locator('audio').evaluate((a) => ({ paused: a.paused, t: a.currentTime, d: a.duration }));
  check('Klick spielt den Ton wirklich ab', !first.paused && first.t > 0.2, JSON.stringify(first));
  check('Knopf heißt jetzt „… anhalten“', /anhalten$/.test(await players.nth(0).locator('[data-play]').getAttribute('aria-label')));
  await players.nth(1).locator('[data-play]').click();
  await settle(page);
  check('ein zweiter Ton hält den ersten an', await players.nth(0).locator('audio').evaluate((a) => a.paused));
  await page.waitForFunction(() => document.querySelectorAll('[data-player] audio')[1].currentTime > 0.3, null, { timeout: 8000 }).catch(() => {});
  await players.nth(1).locator('[data-play]').click(); // pause, then move by keyboard
  const at = await players.nth(1).locator('audio').evaluate((a) => a.currentTime);
  await players.nth(1).locator('[data-seek]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  check('die Stelle lässt sich mit der Tastatur verschieben', (await players.nth(1).locator('audio').evaluate((a) => a.currentTime)) > at + 0.2);

  console.log('Kontakt');
  await page.goto(`${ORIGIN}/unterricht/`);
  await page.locator('.kontakt [data-copy]').click();
  await settle(page);
  check('„Adresse kopieren“ legt die Adresse in die Zwischenablage', (await page.evaluate(() => navigator.clipboard.readText())) === 'anfrage@kleineklangmacher.de');
  check('und sagt es („Kopiert“)', (await page.locator('.kontakt [data-copy-status]').textContent()) === 'Kopiert');
  await page.locator('.kontakt a.button').click();
  await page.waitForURL('**/kontakt/?thema=unterricht');
  check('„Nachricht schreiben“ öffnet das Formular mit dem passenden Thema', (await page.locator('#f-thema').inputValue()) === 'unterricht');
  await page.locator('[data-form] button[type=submit]').click();
  check('leeres Formular wird nicht gesendet', mails.length === 0);
  await page.fill('#f-name', 'Testfamilie Müller');
  await page.fill('#f-email', 'test@example.org');
  await page.fill('#f-nachricht', 'Gibt es noch einen Platz im Eltern-Kind-Kurs?');
  await page.locator('[data-form] button[type=submit]').click();
  await page.waitForFunction(() => document.querySelector('[data-form-status]').getAttribute('data-state') === 'ok', null, { timeout: 8000 }).catch(() => {});
  const m = mails[0] || {};
  check('Formular kommt beim Dienst an, mit Name, Adresse, Thema und Nachricht', m.name === 'Testfamilie Müller' && m.email === 'test@example.org' && m.thema === 'Unterricht' && /Eltern-Kind-Kurs/.test(m.nachricht || ''), JSON.stringify(m));
  check('Besucherin sieht die Bestätigung, das Formular ist geleert', /angekommen/.test(await page.locator('[data-form-status]').textContent()) && (await page.locator('#f-name').inputValue()) === '');
  await page.fill('#f-name', 'Bot');
  await page.fill('#f-email', 'bot@example.org');
  await page.fill('#f-nachricht', 'Kaufen Sie jetzt');
  await page.locator('#f-website').evaluate((el) => { el.value = 'http://spam.example'; });
  await page.locator('[data-form] button[type=submit]').click();
  await settle(page);
  check('ein Bot, der das Fallenfeld füllt, sendet nichts', mails.length === 1);

  // ---- the same form on a build without any form service (what runs on GitHub Pages today)
  const plainEnv = { ...process.env, DIST: 'tests/.out/dist-plain', PORT: '4185' };
  delete plainEnv.ANALYTICS_ENDPOINT;
  delete plainEnv.FORM_ENDPOINT;
  execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { env: plainEnv, stdio: 'ignore' });
  const plain = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env: plainEnv });
  await new Promise((resolve) => plain.stdout.on('data', (d) => String(d).includes('Vorschau') && resolve()));
  const p3 = await context.newPage();
  await p3.goto('http://localhost:4185/kontakt/?thema=konzert');
  await p3.fill('#f-name', 'Kulturamt Musterstadt');
  await p3.fill('#f-email', 'kultur@example.org');
  await p3.fill('#f-nachricht', 'Wir suchen ein Kinderkonzert für den 12. Juni.');
  await p3.locator('[data-form] button[type=submit]').click();
  const ways = p3.locator('[data-send-ways]');
  check('ohne Formulardienst: drei Wege zum Absenden erscheinen', await ways.isVisible());
  const mailto = decodeURIComponent(await ways.locator('[data-way="mail"]').getAttribute('href'));
  const gmail = decodeURIComponent(await ways.locator('[data-way="gmail"]').getAttribute('href'));
  check('Mailprogramm-Link trägt Adresse, Betreff und die ganze Nachricht', /^mailto:anfrage@kleineklangmacher\.de\?subject=Anfrage über die Website: Konzert oder Workshop&body=Wir suchen ein Kinderkonzert/.test(mailto) && /Kulturamt Musterstadt/.test(mailto), mailto);
  check('Gmail-Link öffnet eine fertige Nachricht an Yaiza', /^https:\/\/mail\.google\.com\/mail\/\?view=cm&fs=1&to=anfrage@kleineklangmacher\.de&su=Anfrage/.test(gmail) && /Kinderkonzert/.test(gmail), gmail);
  await ways.locator('[data-way="copy"]').click();
  await settle(p3);
  const copied = await p3.evaluate(() => navigator.clipboard.readText());
  check('„Nachricht kopieren“ kopiert Adresse, Betreff und Text', /^An: anfrage@kleineklangmacher\.de\nBetreff: Anfrage/.test(copied) && /12\. Juni/.test(copied), copied);
  await p3.close();
  plain.kill();

  console.log('Statistik');
  await settle(page);
  const views = hits.filter((h) => !h.e).map((h) => h.p);
  const events = hits.filter((h) => h.e).map((h) => h.p);
  check('jeder Seitenaufruf wird gezählt', ['/lieder/', '/unterricht/', '/kontakt/'].every((p) => views.includes(p)), views.join(' '));
  check('gezählt werden auch: Hörbeispiel, Adresse kopiert, Formular gesendet', ['hoerbeispiel', 'adresse-kopiert', 'formular-gesendet'].every((e) => events.includes(e)), events.join(' '));
  check('ohne Cookies und ohne Speicher im Browser', (await context.cookies()).length === 0 && (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0);
  check('die Sicherheitsregeln der Seite (CSP) lassen Zähler und Formular durch', cspErrors.length === 0, cspErrors.join(' | '));
  const before = hits.length;
  const quiet = await browser.newContext({ locale: 'de-DE' });
  await quiet.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
  const p2 = await quiet.newPage();
  await p2.goto(`${ORIGIN}/`);
  await settle(p2);
  check('wer „nicht verfolgen“ eingestellt hat, wird nicht gezählt', hits.length === before);
  await quiet.close();

  console.log('Kleinigkeiten');
  const phone = await browser.newContext({ viewport: { width: 375, height: 740 }, hasTouch: true, locale: 'de-DE', permissions: ['clipboard-read', 'clipboard-write'] });
  const q = await phone.newPage();
  await q.goto(`${ORIGIN}/ueber-mich/#presse`);
  check('„Presse“ ist im Menü markiert, wenn man bei der Presse ist', (await q.locator('[data-nav] a[aria-current="location"]').textContent()) === 'Presse');
  await q.locator('[data-nav-toggle]').click();
  check('der Menüknopf heißt offen „Schließen“', (await q.locator('[data-nav-toggle]').textContent()).trim() === 'Schließen');
  await q.locator('[data-nav-toggle]').click();
  check('und zu wieder „Menü“', (await q.locator('[data-nav-toggle]').textContent()).trim() === 'Menü');
  const top = await q.evaluate(() => { window.scrollTo({ top: 1800, behavior: 'instant' }); return document.querySelector('.site-header').getBoundingClientRect().top; });
  check('auf dem Handy bleibt die Kopfzeile beim Scrollen oben', top === 0, String(top));
  await q.locator('.to-top').click();
  await q.waitForFunction(() => window.scrollY < 5, null, { timeout: 5000 }).catch(() => {});
  check('„Nach oben“ in der Fußzeile bringt nach oben', (await q.evaluate(() => window.scrollY)) < 5);
  check('Fußzeile zeigt Mail und Instagram', (await q.locator('.footer-contact a').count()) === 2);
  await q.goto(`${ORIGIN}/termine/`);
  await q.locator('[data-share]').first().click();
  await settle(q);
  const shared = await q.evaluate(() => navigator.clipboard.readText());
  // (the first upcoming event: which one that is changes as dates pass)
  const next = upcoming()[0];
  check('„Teilen“ gibt Titel, Datum, Ort und den Link genau zu diesem Termin weiter', shared.includes(next.title) && shared.includes(next.label) && shared.includes(next.place) && shared.endsWith(`${ORIGIN}/termine/#${next.id}`), shared);
  await q.goto(`${ORIGIN}/termine/#muellmonster-konzert-wixhausen`);
  // (the page scrolls there smoothly: wait until it has arrived)
  await q.waitForFunction(() => document.querySelector('#muellmonster-konzert-wixhausen').getBoundingClientRect().top < 400, null, { timeout: 5000 }).catch(() => {});
  check('der geteilte Link führt zu genau diesem Termin', await q.locator('#muellmonster-konzert-wixhausen').evaluate((el) => el.matches(':target') && el.getBoundingClientRect().top < 400));
  await q.goto(`${ORIGIN}/floete/`);
  check('jedes Foto zeigt, dass es sich vergrößern lässt', (await q.locator('a[data-zoom] .zoom-hint:visible').count()) === (await q.locator('a[data-zoom]').count()));
  await q.locator('a[data-zoom]').first().tap();
  const track = q.locator('.lightbox-track');
  const count = () => q.locator('.lightbox-count').textContent();
  const until = (text) => q.waitForFunction((t) => document.querySelector('.lightbox-count').textContent === t, text, { timeout: 5000 }).catch(() => {});
  check('groß: die Fotos liegen in einer Reihe, die beim Wischen einrastet', (await track.evaluate((t) => getComputedStyle(t).scrollSnapType)) === 'x mandatory' && (await q.locator('.lightbox-slide').count()) === 8);
  await track.evaluate((t) => t.scrollTo({ left: t.clientWidth, behavior: 'instant' }));
  await until('Bild 2 von 8');
  check('Wischen nach links zeigt das nächste Foto', (await count()) === 'Bild 2 von 8', await count());
  check('und es wird dabei wirklich geladen', await q.waitForFunction(() => document.querySelector('.lightbox-slide[data-current] img').naturalWidth > 0, null, { timeout: 5000 }).then(() => true, () => false));
  await track.evaluate((t) => t.scrollTo({ left: 0, behavior: 'instant' }));
  await until('Bild 1 von 8');
  check('Wischen nach rechts das vorige', (await count()) === 'Bild 1 von 8', await count());
  check('es werden nur das gezeigte Foto und seine Nachbarn geladen, nicht alle acht', (await q.locator('.lightbox-slide img[src]').count()) <= 3);
  const bar = await q.locator('.lightbox-bar').boundingBox();
  check('die Knöpfe sitzen auf dem Handy unten, beim Daumen', bar.y > 740 * 0.8, String(bar.y));
  await q.locator('.lightbox [data-next]').tap();
  await until('Bild 2 von 8');
  check('der Pfeil blättert weiter', (await count()) === 'Bild 2 von 8');
  await q.evaluate(() => {
    const d = document.querySelector('dialog.lightbox');
    const t = (y) => new Touch({ identifier: 1, target: d, clientX: 180, clientY: y });
    d.dispatchEvent(new TouchEvent('touchstart', { touches: [t(200)], changedTouches: [t(200)], bubbles: true }));
    d.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(420)], bubbles: true }));
  });
  check('Wischen nach unten schließt das große Foto', !(await q.locator('dialog.lightbox').evaluate((d) => d.open)));

  console.log('Handy');
  const row = q.locator('.swipe-row');
  const fits = await row.evaluate((r) => ({ snap: getComputedStyle(r).scrollSnapType, over: r.scrollWidth - r.clientWidth, first: r.children[0].getBoundingClientRect().width, next: r.children[1].getBoundingClientRect().left }));
  check('Flöte: die acht Fotos liegen nebeneinander und rasten beim Wischen ein', fits.snap === 'x mandatory' && fits.over > 1500, JSON.stringify(fits));
  check('das nächste Foto schaut am Rand heraus (man sieht, dass es weitergeht)', fits.next < 375 - 30, JSON.stringify(fits));
  check('darunter steht, wo man ist: „1 / 8“', (await q.locator('.swipe-count').textContent()) === '1 / 8');
  await row.evaluate((r) => r.scrollTo({ left: 99999, behavior: 'instant' }));
  await q.waitForFunction(() => document.querySelector('.swipe-count').textContent === '8 / 8', null, { timeout: 5000 }).catch(() => {});
  check('am Ende „8 / 8“', (await q.locator('.swipe-count').textContent()) === '8 / 8');
  check('die Seite selbst lässt sich dabei nicht seitlich schieben', (await q.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0);
  check('Flöte ist auf dem Handy höchstens vier Bildschirme lang', (await q.evaluate(() => document.documentElement.scrollHeight)) < 4 * 740);
  await q.goto(`${ORIGIN}/projekte/`);
  const list = await q.locator('.cards--list .card').first().evaluate((c) => ({ pic: c.querySelector('.zoom').getBoundingClientRect(), text: c.querySelector('figcaption').getBoundingClientRect() }));
  check('Projekte: Plakat klein links, Text rechts daneben', list.text.left > list.pic.right && list.pic.width < 160, JSON.stringify(list));
  await q.goto(`${ORIGIN}/`);
  const total = await q.locator('[data-termine] > li').count();
  check(`Startseite zeigt auf dem Handy die nächsten drei von ${total} Terminen`, total > 3 && (await q.locator('[data-termine] > li:visible').count()) === 3);
  check('und sagt, wie viele es insgesamt sind', (await q.locator('.termine .more-link').innerText()).replace(/\s+/g, ' ') === `Alle ${total} Termine und Kalender`, await q.locator('.termine .more-link').innerText());
  const tap = await q.locator('.termin-links a:visible, .termin-links .share:visible').evaluateAll((els) => Math.min(...els.map((e) => e.getBoundingClientRect().height)));
  check('„In den Kalender“ und „Teilen“ sind Knöpfe in Daumengröße (44 px)', tap >= 44, String(tap));
  const order = await q.locator('[data-termine] > li').first().evaluate((li) => li.querySelector('.termin-place').getBoundingClientRect().top < li.querySelector('.termin-links').getBoundingClientRect().top);
  check('der Ort steht vor den Knöpfen', order);
  await page.goto(`${ORIGIN}/`);
  check('am Computer bleiben alle Termine und die Karten im Raster', (await page.locator('[data-termine] > li:visible').count()) === total && !(await page.locator('.only-phone').first().isVisible()));
  await page.goto(`${ORIGIN}/floete/`);
  check('am Computer keine Wischreihe und keine „1 / 8“-Zeile', (await page.locator('.swipe-row').evaluate((r) => getComputedStyle(r).display)) === 'grid' && !(await page.locator('.swipe-meta').isVisible()));
  await phone.close();

  console.log('Termine');
  const ics = await (await page.request.get(`${ORIGIN}/termine/nacht-im-kinderzimmer-sonntag.ics`)).text();
  check('Kalenderdatei eines Termins: 24.1.2027, 11 Uhr deutscher Zeit', /BEGIN:VEVENT/.test(ics) && /DTSTART:20270124T100000Z/.test(ics) && /\r\n/.test(ics));
  const feed = await (await page.request.get(`${ORIGIN}/termine.ics`)).text();
  const want = upcoming().reduce((n, t) => n + t.dates.length, 0);
  check(`Kalender zum Abonnieren enthält alle ${want} Tage`, (feed.match(/BEGIN:VEVENT/g) || []).length === want);
  await page.goto(`${ORIGIN}/termine/`);
  const abo = await page.locator('[data-feed="webcal"]').getAttribute('href');
  check('„Kalender abonnieren“ zeigt auf den Kalender dieser Adresse, nicht auf eine fremde', abo === `webcal://localhost:${SITE}/termine.ics`, abo);
  const reached = await page.request.get(abo.replace('webcal:', 'http:'));
  check('und dort liegt wirklich ein Kalender', reached.ok() && /text\/calendar/.test(reached.headers()['content-type']) && /BEGIN:VEVENT/.test(await reached.text()));
  await page.locator('[data-feed="copy"]').click();
  await settle(page);
  check('„Kalender-Adresse kopieren“ kopiert genau diese Adresse', (await page.evaluate(() => navigator.clipboard.readText())) === `http://localhost:${SITE}/termine.ics`);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('.termin-links a[download]').first().click()]);
  check('„In den Kalender“ lädt eine .ics-Datei', download.suggestedFilename().endsWith('.ics'));
  await context.close();

  // ---- the command-line tool, on a copy of the data
  const copy = join(ROOT, 'tests/.out/termine-test.json');
  mkdirSync(dirname(copy), { recursive: true });
  copyFileSync(join(ROOT, 'content/termine.json'), copy);
  const cli = (...args) => {
    try {
      return { ok: true, out: execFileSync(process.execPath, [join(ROOT, 'scripts/termine.mjs'), ...args], { env: { ...process.env, TERMINE_FILE: copy }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
    } catch (e) {
      return { ok: false, out: String(e.stderr || e.stdout) };
    }
  };
  const read = () => JSON.parse(readFileSync(copy, 'utf8')).termine;
  cli('add', '--date', '2027-05-09', '--time', '16 Uhr', '--title', 'Testkonzert', '--place', 'Testsaal');
  check('Werkzeug: Termin hinzufügen', read().some((t) => t.id === 'testkonzert-2027-05-09' && t.time === '16 Uhr'));
  cli('move', 'testkonzert-2027-05-09', '--date', '2027-05-16');
  const moved = read().find((t) => t.id === 'testkonzert-2027-05-09');
  check('Werkzeug: verlegen merkt sich das alte Datum', moved.status === 'verlegt' && moved.dates[0] === '2027-05-16' && moved.previousDates[0] === '2027-05-09');
  cli('cancel', 'testkonzert-2027-05-09', '--note', 'Fällt wegen Krankheit aus');
  cli('move', 'muellmonster-konzert-wixhausen', '--date', '2027-03-13', '--time', '15 Uhr');
  cli('set', 'nacht-im-kinderzimmer-sonntag', '--status', 'ausverkauft');
  check('Werkzeug: absagen', read().find((t) => t.id === 'testkonzert-2027-05-09').status === 'abgesagt');
  const bad = cli('add', '--date', '2027-02-30', '--title', 'Unsinn', '--place', 'Nirgends');
  check('Werkzeug: lehnt den 30. Februar ab und speichert nichts', !bad.ok && /kein Datum/.test(bad.out) && !read().some((t) => t.title === 'Unsinn'));
  const built = (() => {
    try {
      execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { env: { ...process.env, DIST: 'tests/.out/dist-cli', TERMINE_FILE: copy }, stdio: 'ignore' });
      return readFileSync(join(ROOT, 'tests/.out/dist-cli/termine/index.html'), 'utf8');
    } catch (e) {
      return '';
    }
  })();
  check('die Seite zeigt den abgesagten Termin als „Abgesagt“ mit Hinweis', /class="badge">Abgesagt/.test(built) && /Fällt wegen Krankheit aus/.test(built));
} finally {
  await browser.close();
  server.kill();
  service.close();
}

// What the counter received, as a page for the report.
const row = (h) => `<tr><td>${h.e ? 'Aktion' : 'Seitenaufruf'}</td><td>${h.p}</td><td>${(h.t || '').replace(/</g, '&lt;')}</td><td>${h.s || ''}</td></tr>`;
writeFileSync(join(ROOT, 'tests/.out/statistik.html'), `<!doctype html><meta charset="utf-8"><title>Zähler</title><style>body{font:22px/1.4 Arial,sans-serif;margin:32px;color:#1E1522}h1{font-size:34px;margin:0 0 6px}p{margin:0 0 18px;color:#5A4E5F}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:8px 14px;border-bottom:1px solid #D8CEDB}th{background:#F5F3F6}td:first-child{font-weight:700}</style><h1>Was beim Zähler ankam</h1><p>${hits.length} Meldungen aus dem Testlauf: Seitenaufrufe und Aktionen. Kein Name, keine Kennung, kein Cookie.</p><table><tr><th>Art</th><th>Seite / Aktion</th><th>Titel</th><th>Bildschirm</th></tr>${hits.map(row).join('')}</table>`);

console.log(failed ? `\n${failed} Funktion(en) arbeiten nicht.` : '\nAlle Funktionen arbeiten.');
process.exit(failed ? 1 : 0);
