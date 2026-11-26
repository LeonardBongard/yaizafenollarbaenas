// Termine: loading, checking and splitting into upcoming and past.
// The data lives in content/termine.json so that a person or an agent can
// change it without touching code. Every change is validated here; the build
// refuses invalid data.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dateLabel, todayIso } from './dates.mjs';

export const FILE = process.env.TERMINE_FILE || fileURLToPath(new URL('../../content/termine.json', import.meta.url));

export const STATUS = {
  geplant: null,
  verlegt: 'Verlegt',
  abgesagt: 'Abgesagt',
  ausverkauft: 'Ausverkauft',
};

const KEYS = ['id', 'dates', 'time', 'title', 'sub', 'place', 'address', 'link', 'status', 'note', 'previousDates'];
const isDate = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const text = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

/** Returns a list of problems in plain German; empty when everything is fine. */
export function validate(list) {
  const errors = [];
  if (!Array.isArray(list)) return ['"termine" muss eine Liste sein'];
  const seen = new Set();
  list.forEach((t, i) => {
    const at = `Termin ${i + 1}${t && t.id ? ` (${t.id})` : ''}`;
    const err = (m) => errors.push(`${at}: ${m}`);
    if (!t || typeof t !== 'object') return err('ist kein Objekt');
    for (const k of Object.keys(t)) if (!KEYS.includes(k)) err(`unbekanntes Feld "${k}" (erlaubt: ${KEYS.join(', ')})`);
    if (typeof t.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) err('id fehlt oder enthält anderes als a–z, 0–9 und Bindestriche');
    else if (seen.has(t.id)) err('id kommt doppelt vor');
    else seen.add(t.id);
    if (!Array.isArray(t.dates) || t.dates.length === 0) err('dates braucht mindestens ein Datum');
    else {
      t.dates.forEach((d) => !isDate(d) && err(`"${d}" ist kein Datum im Format JJJJ-MM-TT`));
      if ([...t.dates].sort().join() !== t.dates.join()) err('dates müssen aufsteigend sortiert sein');
      if (new Set(t.dates).size !== t.dates.length) err('ein Datum steht doppelt in dates');
    }
    if (t.time !== undefined && !/^([01]?\d|2[0-3])([.:][0-5]\d)? Uhr$/.test(t.time)) err('time muss wie "11 Uhr" oder "19.30 Uhr" aussehen');
    if (!text(t.title, 120)) err('title fehlt oder ist länger als 120 Zeichen');
    if (t.sub !== undefined && !text(t.sub, 180)) err('sub ist leer oder länger als 180 Zeichen');
    if (!text(t.place, 120)) err('place fehlt oder ist länger als 120 Zeichen');
    if (t.address !== undefined && !text(t.address, 160)) err('address ist leer oder zu lang');
    if (t.link !== undefined) {
      if (!t.link || !text(t.link.label, 60)) err('link.label fehlt oder ist länger als 60 Zeichen');
      if (!t.link || typeof t.link.href !== 'string' || !(/^https:\/\/[^\s"<>]+$/.test(t.link.href) || /^[a-z0-9-]+\/$/.test(t.link.href))) err('link.href muss mit https:// beginnen oder eine Seite dieser Website sein, z. B. "nebenan/"');
    }
    if (t.status !== undefined && !(t.status in STATUS)) err(`status muss eines sein von: ${Object.keys(STATUS).join(', ')}`);
    if (t.note !== undefined && !text(t.note, 200)) err('note ist leer oder länger als 200 Zeichen');
    if (t.previousDates !== undefined && (!Array.isArray(t.previousDates) || !t.previousDates.every(isDate))) err('previousDates muss eine Liste von Daten sein');
    if (t.status === 'verlegt' && !(t.previousDates && t.previousDates.length)) err('status "verlegt" braucht previousDates (das alte Datum)');
    return undefined;
  });
  return errors;
}

export function load(file = FILE) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const errors = validate(data.termine);
  if (errors.length) throw new Error(`${file} ist nicht gültig:\n  ${errors.join('\n  ')}`);
  return data.termine;
}

const decorate = (t) => ({
  ...t,
  status: t.status || 'geplant',
  until: t.dates[t.dates.length - 1],
  label: dateLabel(t.dates, t.time),
  was: t.previousDates && t.previousDates.length ? dateLabel(t.previousDates) : null,
});

/** Dates that are today or later, soonest first. */
export const upcoming = (today = todayIso(), list = load()) =>
  list.map(decorate).filter((t) => t.until >= today).sort((a, b) => a.dates[0].localeCompare(b.dates[0]));

/** Dates that are over, most recent first. Cancelled ones are left out. */
export const past = (today = todayIso(), list = load()) =>
  list.map(decorate).filter((t) => t.until < today && t.status !== 'abgesagt').sort((a, b) => b.until.localeCompare(a.until));
