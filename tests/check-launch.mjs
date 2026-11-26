#!/usr/bin/env node
// "Darf die Seite online gehen?" — the launch gate.
//
// The other checks make sure the site is built correctly. This one makes sure
// nothing unfinished is published: placeholders, drafts, example tones, the
// comparison layout, soft photos, a test address, switched-off functions. It is expected to FAIL until the open
// points in docs/launch-audit/ are closed.
//
// Usage: node tests/check-launch.mjs   (after node build.mjs)

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../src/data/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const images = JSON.parse(readFileSync(join(ROOT, 'src/data/images.json'), 'utf8'));

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
const pages = walk(DIST).map((f) => ({ name: `/${relative(DIST, f).replace(/index\.html$/, '')}`, html: readFileSync(f, 'utf8') }));
const where = (test) => pages.filter((p) => test(p.html)).map((p) => p.name);

const checks = [
  {
    name: 'Keine Platzhalter (gestrichelte Felder)',
    bad: where((h) => /class="todo"/.test(h)),
  },
  {
    name: 'Impressum und Datenschutz sind keine Entwürfe mehr',
    bad: where((h) => /class="draft-note"/.test(h)),
  },
  {
    name: 'Keine Beispieltöne mehr: echte Aufnahmen eingetragen (content/lieder.json)',
    bad: where((h) => /Hörbeispiel folgt|Beispielton, Aufnahme folgt/.test(h)),
  },
  {
    name: 'Kein Entwurf im Bau (Vergleichsfassung, unfertige Projektseite)',
    bad: ['einseiter', 'nebenan'].filter((d) => existsSync(join(DIST, d))).map((d) => `/${d}/`),
  },
  {
    name: 'Alle Fotos haben mindestens 1000 px an der längeren Kante',
    bad: Object.entries(images).filter(([, i]) => Math.max(i.width, i.height) < 1000).map(([slug, i]) => `${slug} (${i.width} × ${i.height} px)`),
  },
  {
    name: 'Es stehen Termine auf der Startseite',
    bad: /data-until=/.test(pages.find((p) => p.name === '/')?.html || '') ? [] : ['keine kommenden Termine in content/termine.json'],
  },
];

let open = 0;
for (const c of checks) {
  const ok = c.bad.length === 0;
  if (!ok) open += 1;
  console.log(`${ok ? '  ✓' : '  ✗'}  ${c.name}${ok ? '' : `\n       ${c.bad.join('\n       ')}`}`);
}
console.log(open ? `\n${open} von ${checks.length} Punkten offen: noch nicht veröffentlichen.` : '\nAlles erledigt: die Seite darf online gehen.');
process.exit(open ? 1 : 0);
