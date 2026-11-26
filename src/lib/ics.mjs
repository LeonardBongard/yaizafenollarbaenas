// Calendar files (iCalendar, RFC 5545) for the Termine: one per event to save
// it, and one feed with everything upcoming to subscribe to.

import { site } from '../data/site.mjs';

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Lines longer than 75 bytes must be folded (continuation lines start with a space).
const fold = (line) => {
  const out = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 75;
    while (Buffer.byteLength(rest.slice(0, cut)) > 75) cut -= 1;
    out.push(rest.slice(0, cut));
    rest = ` ${rest.slice(cut)}`;
  }
  out.push(rest);
  return out.join('\r\n');
};

// Hours between German time and UTC on a given day (1 in winter, 2 in summer).
const berlinOffset = (date) =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hour12: false }).format(new Date(`${date}T12:00:00Z`))) - 12;

const compact = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const nextDay = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

function vevent(t, date) {
  const m = /^(\d{1,2})(?:[.:](\d{2}))? Uhr$/.exec(t.time || '');
  const when = [];
  if (m) {
    const start = new Date(Date.UTC(...date.split('-').map((n, i) => (i === 1 ? n - 1 : Number(n))), Number(m[1]) - berlinOffset(date), Number(m[2] || 0)));
    when.push(`DTSTART:${compact(start)}`, `DTEND:${compact(new Date(start.getTime() + 3600000))}`);
  } else {
    when.push(`DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${nextDay(date).replace(/-/g, '')}`);
  }
  const description = [t.sub, t.note, t.link && /^https:/.test(t.link.href) ? t.link.href : `${site.url}/termine/`].filter(Boolean).join('\n');
  return [
    'BEGIN:VEVENT',
    `UID:${t.id}-${date}@${new URL(site.url).host}`,
    `DTSTAMP:${compact(new Date(`${date}T00:00:00Z`))}`,
    ...when,
    `SUMMARY:${esc(t.status === 'abgesagt' ? `Abgesagt: ${t.title}` : t.title)}`,
    `LOCATION:${esc([t.place, t.address].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${esc(description)}`,
    `STATUS:${t.status === 'abgesagt' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
  ];
}

/** One calendar with the given events (every date of a multi-date event). */
export function calendar(events, name = site.name) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${site.name}//Termine//DE`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
    ...events.flatMap((t) => t.dates.flatMap((d) => vevent(t, d))),
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
