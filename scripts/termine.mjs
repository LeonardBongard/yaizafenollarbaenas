#!/usr/bin/env node
// Termine pflegen, ohne die Datei von Hand zu bearbeiten. Jede Änderung wird
// geprüft, bevor sie gespeichert wird; bei einem Fehler bleibt die Datei, wie
// sie war.
//
//   node scripts/termine.mjs list                      alle Termine, kommende zuerst
//   node scripts/termine.mjs check                     Datei prüfen
//   node scripts/termine.mjs add --date 2027-05-09 --time "16 Uhr" \
//        --title "Das Müllmonster-Konzert" --sub "Kinderkonzert im Ensemble" \
//        --place "Alte Oper Frankfurt" [--address "Opernplatz 1, Frankfurt"] \
//        [--link https://… --link-label "Tickets"] [--id eigener-name]
//        (mehrere Tage: --date 2027-05-09,2027-05-10)
//   node scripts/termine.mjs move ID --date 2027-05-16 [--time "17 Uhr"] [--note "…"]
//        verlegt den Termin und merkt sich das alte Datum
//   node scripts/termine.mjs cancel ID [--note "…"]    sagt ab (bleibt bis zum Datum sichtbar)
//   node scripts/termine.mjs set ID --feld wert …      ändert einzelne Felder
//        (title, sub, place, address, time, note, status, link, link-label; "-" löscht ein Feld)
//   node scripts/termine.mjs remove ID                 löscht den Termin ganz
//
// Danach: npm run check   (baut die Seite und prüft sie)

import { readFileSync, writeFileSync } from 'node:fs';
import { FILE, STATUS, validate } from '../src/lib/termine.mjs';
import { dateLabel, todayIso } from '../src/lib/dates.mjs';

const [command, ...rest] = process.argv.slice(2);
const die = (msg) => {
  console.error(msg);
  process.exit(1);
};

function parseArgs(args) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith('--')) {
      if (args[i + 1] === undefined) die(`Wert fehlt für ${args[i]}`);
      out[args[i].slice(2)] = args[i + 1];
      i += 1;
    } else out._.push(args[i]);
  }
  return out;
}

const data = JSON.parse(readFileSync(FILE, 'utf8'));
const list = data.termine;
const args = parseArgs(rest);

const slug = (s) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48).replace(/-$/, '');

const find = (id) => list.find((t) => t.id === id) || die(`Kein Termin mit der id "${id}". Vorhanden: ${list.map((t) => t.id).join(', ')}`);

const line = (t) => `${t.id}\n    ${dateLabel(t.dates, t.time)} · ${t.title} · ${t.place}${t.status && t.status !== 'geplant' ? ` · ${STATUS[t.status]}` : ''}`;

function save(changed) {
  const errors = validate(list);
  if (errors.length) die(`Nicht gespeichert:\n  ${errors.join('\n  ')}`);
  list.sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
  writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
  if (changed) console.log(line(changed));
  console.log('Gespeichert. Jetzt: npm run check');
}

function applyFields(t, a) {
  const set = (key, value) => {
    if (value === '-') delete t[key];
    else t[key] = value;
  };
  for (const key of ['title', 'sub', 'place', 'address', 'time', 'note', 'status']) if (a[key] !== undefined) set(key, a[key]);
  if (a.link !== undefined) {
    if (a.link === '-') delete t.link;
    else t.link = { href: a.link, label: a['link-label'] || (t.link && t.link.label) || 'Mehr dazu' };
  } else if (a['link-label'] !== undefined && t.link) t.link.label = a['link-label'];
}

switch (command) {
  case 'list': {
    const today = todayIso();
    const sorted = [...list].sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
    const coming = sorted.filter((t) => t.dates[t.dates.length - 1] >= today);
    const over = sorted.filter((t) => t.dates[t.dates.length - 1] < today);
    console.log(`Kommend (${coming.length}):\n${coming.map(line).join('\n') || '  keine'}`);
    if (over.length) console.log(`\nVorbei (${over.length}):\n${over.map(line).join('\n')}`);
    break;
  }
  case 'check': {
    const errors = validate(list);
    if (errors.length) die(`${errors.length} Problem(e):\n  ${errors.join('\n  ')}`);
    console.log(`${list.length} Termine, alles in Ordnung.`);
    break;
  }
  case 'add': {
    if (!args.date || !args.title || !args.place) die('add braucht mindestens --date, --title und --place');
    const dates = args.date.split(',').map((d) => d.trim()).sort();
    let id = args.id || slug(`${args.title}-${dates[0]}`);
    while (list.some((t) => t.id === id)) id += '-2';
    const t = { id, dates };
    applyFields(t, args);
    list.push(t);
    save(t);
    break;
  }
  case 'move': {
    const t = find(args._[0]);
    if (!args.date) die('move braucht --date mit dem neuen Datum');
    t.previousDates = t.dates;
    t.dates = args.date.split(',').map((d) => d.trim()).sort();
    t.status = 'verlegt';
    applyFields(t, { time: args.time, note: args.note });
    save(t);
    break;
  }
  case 'cancel': {
    const t = find(args._[0]);
    t.status = 'abgesagt';
    applyFields(t, { note: args.note });
    save(t);
    break;
  }
  case 'set': {
    const t = find(args._[0]);
    if (args.date) t.dates = args.date.split(',').map((d) => d.trim()).sort();
    applyFields(t, args);
    save(t);
    break;
  }
  case 'remove': {
    const t = find(args._[0]);
    list.splice(list.indexOf(t), 1);
    save();
    console.log(`Gelöscht: ${t.id}`);
    break;
  }
  default:
    die('Befehle: list, check, add, move, cancel, set, remove. Beispiele stehen oben in scripts/termine.mjs und in AGENTS.md.');
}
