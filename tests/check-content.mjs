#!/usr/bin/env node
// Nothing Yaiza wrote may get lost. tests/fixtures/draft-texts.json holds every
// text, image description and link of her draft; this check makes sure each one
// is on the site.
// Deliberate changes are listed in CHANGED below, with the reason.
//
// Usage: node tests/check-content.mjs   (after node build.mjs)

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const draft = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/draft-texts.json'), 'utf8'));

const CHANGED = {
  // The draft offered two versions of the intro, separated by " / ". The site
  // shows the second one until Yaiza picks.
  'Ich gestalte Konzerte für Kinder und Erwachsene, unterrichte die Kleinsten und spiele Flöte auf der Bühne, im Orchester und in Jam Sessions. / Ich gestalte Konzerte, entwickle eigene Musikprojekte, unterrichte Kleine und Große und spiele Flöte, vom Solo bis zum Orchester.':
    'Ich gestalte Konzerte, entwickle eigene Musikprojekte, unterrichte Kleine und Große und spiele Flöte, vom Solo bis zum Orchester.',
  // Placeholders in the draft's footer are real links now.
  // The samples play now (example tones until the recordings arrive).
  'Hörbeispiel folgt': 'Beispielton, Aufnahme folgt',
  // The song is called "Das Müllmonster" (the draft said "Müll für alle").
  'Müll für alle': 'Das Müllmonster',
  // Her Instagram name has no dot (the draft had one).
  '@kleine.klangmacher': '@kleineklangmacher',
  // Two songs in one recording, no titles: "Medley aus …".
  'TITEL': 'Medley',
  // The Musical photo is by Lisa Tihanyi for Musical Inc. (credit added later).
  'Fotos: Livio Baumgarten (Performance), Caroline Schneider (Dr. Hoch’s Konservatorium, Flambingo-Sinfonie, Müllmonster-Konzert), Silke Gundlach (Sommerserenade), © Alte Oper Frankfurt/Salar Baygan (Alte Oper), privat':
    'Fotos: Livio Baumgarten (Performance), Caroline Schneider (Dr. Hoch’s Konservatorium, Flambingo-Sinfonie, Müllmonster-Konzert), Silke Gundlach (Sommerserenade), Lisa Tihanyi für Musical Inc. (Musical), © Alte Oper Frankfurt/Salar Baygan (Alte Oper), privat',
  // "Nebenan" won the 3rd prize (certificate of 4 Dec 2026).
  'Zweite Runde im Unternehmenswettbewerb der Hochschule für Musik Detmold': '3. Preis im Wettbewerb „Unternehmen: Musik“ 2026 der Hochschule für Musik Detmold, für mein Projekt „Nebenan“',
  // Instagram is an icon now; the word is still read out to screen readers.
  'Instagram:': null,
  // Own domain instead of the gmx address.
  'kleineklangmacher@gmx.de': 'info@kleineklangmacher.de',
  IMPRESSUM: 'Impressum',
  DATENSCHUTZ: 'Datenschutz',
};

const LINK_CHANGED = {
  'https://www.instagram.com/kleine.klangmacher/': 'https://www.instagram.com/kleineklangmacher/',
  'mailto:kleineklangmacher@gmx.de': 'mailto:info@kleineklangmacher.de',
};

const ALT_CHANGED = {
  // The poster names Dr. Hoch's Konservatorium, not the Ascensus Orchester.
  'Konzertplakat des Ascensus Orchesters Frankfurt mit Yaiza Fenollar Baenas als Solistin':
    'Konzertplakat von Dr. Hoch’s Konservatorium vom 14. Juli 2023 mit Yaiza Fenollar Baenas als Solistin',
  // Tile pictures are decorative now (alt=""): the link is named by its title.
  'Yaiza im pinken Kostüm bei einem Kinderkonzert': null,
  'Kinder laufen bei einem Musikspiel im Garten an einem Seil': null,
  'Yaiza spielt Piccolo im Orchester': null,
};

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });

// Tags are removed without leaving a gap, so a sentence that the site splits
// with <span lang="es"> still matches.
const visible = (html) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<span class="vh">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
const flat = (s) => s.replace(/\s+/g, '');

const versions = {
  'Website': walk(DIST).filter((f) => !f.endsWith('404.html')),
};

let problems = 0;
for (const [name, files] of Object.entries(versions)) {
  const html = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  const text = flat(visible(html));
  const raw = decode(html);
  const missing = [
    ...draft.texts.filter((t) => CHANGED[t] !== null && !text.includes(flat(CHANGED[t] ?? t))).map((t) => `Text: ${t}`),
    ...draft.alts.filter((a) => ALT_CHANGED[a] !== null && !raw.includes(`alt="${ALT_CHANGED[a] ?? a}"`)).map((a) => `Bildbeschreibung: ${a}`),
    // (a link may gain a "#page=7" anchor or a mail subject)
    ...draft.links.map((l) => LINK_CHANGED[l] ?? l).filter((l) => !raw.includes(`href="${l}"`) && !raw.includes(`href="${l}#`) && !raw.includes(`href="${l}?subject=`)).map((l) => `Link: ${l}`),
  ];
  console.log(`${name}: ${draft.texts.length} Texte, ${draft.alts.length} Bildbeschreibungen, ${draft.links.length} Links geprüft, ${missing.length} fehlen`);
  for (const m of missing) console.log(`  FEHLT  ${m}`);
  problems += missing.length;
}

if (problems) process.exit(1);
console.log(`Alle Inhalte aus dem Entwurf sind auf der Seite (${Object.keys(CHANGED).length + Object.keys(ALT_CHANGED).length} bewusste Änderungen).`);
