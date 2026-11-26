#!/usr/bin/env node
// Nothing Yaiza wrote may get lost. tests/fixtures/draft-texts.json holds every
// text, image description and link of her draft; this check makes sure each one
// is on the site — in the one-page version and in the multi-page version.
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
  IMPRESSUM: 'Impressum',
  DATENSCHUTZ: 'Datenschutz',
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
  'Einseiter': walk(join(DIST, 'einseiter')),
  'Mehrseiter': walk(DIST).filter((f) => !f.includes('/einseiter/') && !f.endsWith('404.html')),
};

let problems = 0;
for (const [name, files] of Object.entries(versions)) {
  const html = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  const text = flat(visible(html));
  const raw = decode(html);
  const missing = [
    ...draft.texts.filter((t) => !text.includes(flat(CHANGED[t] ?? t))).map((t) => `Text: ${t}`),
    ...draft.alts.filter((a) => !raw.includes(`alt="${a}"`)).map((a) => `Bildbeschreibung: ${a}`),
    ...draft.links.filter((l) => !raw.includes(`href="${l}"`)).map((l) => `Link: ${l}`),
  ];
  console.log(`${name}: ${draft.texts.length} Texte, ${draft.alts.length} Bildbeschreibungen, ${draft.links.length} Links geprüft, ${missing.length} fehlen`);
  for (const m of missing) console.log(`  FEHLT  ${m}`);
  problems += missing.length;
}

if (problems) process.exit(1);
console.log(`Alle Inhalte aus dem Entwurf sind auf der Seite (${Object.keys(CHANGED).length} bewusste Änderungen).`);
