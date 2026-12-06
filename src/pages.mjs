// All pages of the site. `path` is the folder below the site root.

import { html } from './lib/html.mjs';
import { site, areas } from './data/site.mjs';
import * as s from './sections.mjs';
import { upcoming } from './lib/termine.mjs';
import { zukunft } from './zukunft.mjs';

const NAME = site.name;

// "Auch auf dieser Seite"-Leiste am Ende jeder Unterseite.
const more = (ctx, current) => html`
<nav class="wrap more" aria-label="Weitere Bereiche">
<p class="kicker">Weiter</p>
<ul>
${areas
    .filter((a) => !a.hash && a.key !== current)
    .map((a) => html`<li><a href="${ctx.href(a.key)}">${a.label}</a></li>`)}
</ul>
</nav>`;

const todo = (text) => html`<span class="todo">${text}</span>`;

// ---------------------------------------------------------------- structured data

const personSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: NAME,
  url: `${site.url}/`,
  image: `${site.url}/img/og.jpg`,
  jobTitle: site.roles.join(', '),
  description: 'Musikvermittlerin, Musikpädagogin und Flötistin. Konzerte für Kinder und Erwachsene, Unterricht und Flöte vom Solo bis zum Orchester.',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Dr. Hoch’s Konservatorium, Frankfurt am Main' },
  sameAs: [site.instagram.url],
});

// "11 Uhr" on 2027-01-24 becomes 2027-01-24T11:00:00+01:00 (German time,
// summer time included), so search engines show the hour.
const startDate = (date, time) => {
  const m = /^(\d{1,2})(?:[.:](\d{2}))? Uhr$/.exec(time || '');
  if (!m) return date;
  const hh = m[1].padStart(2, '0');
  const mm = m[2] || '00';
  const noon = new Date(`${date}T12:00:00Z`);
  const berlin = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hour12: false }).format(noon));
  const offset = berlin - 12;
  return `${date}T${hh}:${mm}:00+0${offset}:00`;
};

const eventSchemas = () =>
  upcoming().flatMap((t) =>
    t.dates.map((date) => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: t.title,
      description: t.sub,
      startDate: startDate(date, t.time),
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: `https://schema.org/${{ abgesagt: 'EventCancelled', verlegt: 'EventRescheduled' }[t.status] || 'EventScheduled'}`,
      ...(t.status === 'verlegt' && t.previousDates ? { previousStartDate: t.previousDates[0] } : {}),
      location: { '@type': 'Place', name: t.place, ...(t.address ? { address: t.address } : {}) },
      ...(t.link && /^https:/.test(t.link.href) ? { url: t.link.href } : {}),
      performer: { '@type': 'Person', name: NAME },
    })),
  );

// ---------------------------------------------------------------- legal pages

const impressum = () => html`
<section class="wrap section legal">
<p class="kicker">Rechtliches</p>
<h1 class="section-title section-title--medium">Impressum</h1>
<p class="draft-note"><strong>Entwurf.</strong> Die gestrichelt markierten Angaben fehlen noch. Ohne ladungsfähige Anschrift darf die Seite in Deutschland nicht online gehen.</p>
<h2 class="sub-title">Angaben gemäß § 5 DDG</h2>
<p>${NAME}<br>${todo('STRASSE UND HAUSNUMMER')}<br>${todo('PLZ UND ORT')}</p>
<h2 class="sub-title">Kontakt</h2>
<p>E-Mail: <a href="mailto:${site.email}">${site.email}</a><br>Telefon: ${todo('TELEFONNUMMER (ODER ZWEITER SCHNELLER KONTAKTWEG)')}</p>
<h2 class="sub-title">Umsatzsteuer</h2>
<p>${todo('KLEINUNTERNEHMERIN NACH § 19 USTG? SONST UST-IDNR.')}</p>
<h2 class="sub-title">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
<p>${NAME}, Anschrift wie oben</p>
<h2 class="sub-title">Bildnachweise</h2>
<p>${site.credits}</p>
</section>`;

const datenschutz = () => html`
<section class="wrap section legal">
<p class="kicker">Rechtliches</p>
<h1 class="section-title section-title--medium">Datenschutz</h1>
<p class="draft-note"><strong>Entwurf.</strong> Dieser Text beschreibt, was die Seite technisch tut. Vor der Veröffentlichung sollte er einmal rechtlich geprüft werden; die gestrichelt markierten Angaben fehlen noch.</p>
<h2 class="sub-title">Kurz gesagt</h2>
<p>Diese Website setzt keine Cookies, nutzt keine Werbedienste und lädt nichts von fremden Servern nach: Schriften, Bilder, Töne und Skripte liegen auf dieser Seite selbst.</p>
<h2 class="sub-title">Verantwortliche</h2>
<p>${NAME}<br>${todo('ANSCHRIFT WIE IM IMPRESSUM')}<br>E-Mail: <a href="mailto:${site.email}">${site.email}</a></p>
<h2 class="sub-title">Hosting</h2>
<p>Die Seite wird bei ${todo('HOSTING-ANBIETER')} gehostet. Beim Aufruf verarbeitet der Anbieter technisch notwendige Daten wie die IP-Adresse, den Zeitpunkt des Abrufs und die aufgerufene Seite in Server-Protokollen, um die Seite auszuliefern und Angriffe abzuwehren (Art. 6 Abs. 1 Buchst. f DSGVO).</p>
${site.analytics.endpoint
    ? html`<h2 class="sub-title">Besucherzählung</h2>
<p>Ich zähle, wie oft Seiten aufgerufen werden, über ${todo('NAME UND SITZ DES ZÄHLDIENSTES')}. Dabei werden keine Cookies gesetzt und nichts in deinem Browser gespeichert; übertragen werden die aufgerufene Seite, die Herkunftsseite, die Bildschirmgröße und technisch bedingt die IP-Adresse, die nicht gespeichert wird (Art. 6 Abs. 1 Buchst. f DSGVO). Wenn dein Browser „Do Not Track“ oder „Global Privacy Control“ sendet, wird nicht gezählt.</p>`
    : ''}
${site.contact.formEndpoint
    ? html`<h2 class="sub-title">Kontaktformular</h2>
<p>Das Formular schickt Name, E-Mail-Adresse, Thema und Nachricht über ${todo('NAME UND SITZ DES FORMULARDIENSTES')} an mein Postfach. Ich verwende die Angaben nur, um zu antworten (Art. 6 Abs. 1 Buchst. b und f DSGVO).</p>`
    : ''}
<h2 class="sub-title">Kontakt per E-Mail</h2>
<p>Wenn du mir eine E-Mail schreibst, verwende ich deine Angaben nur, um die Anfrage zu beantworten (Art. 6 Abs. 1 Buchst. b und f DSGVO), und lösche sie, sobald sie dafür nicht mehr gebraucht werden.</p>
<h2 class="sub-title">Links zu anderen Seiten</h2>
<p>Links zu Instagram und zu Presseartikeln sind einfache Links. Erst wenn du sie anklickst, werden Daten an die jeweiligen Anbieter übertragen; dort gelten deren Datenschutzbestimmungen.</p>
<h2 class="sub-title">Fotos</h2>
<p>Wenn du ein Foto, auf dem du oder dein Kind zu sehen ist, entfernt haben möchtest, schreib mir.</p>
<h2 class="sub-title">Deine Rechte</h2>
<p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei ${todo('ZUSTÄNDIGE AUFSICHTSBEHÖRDE')}.</p>
</section>`;

const notFound = (ctx) => html`
<section class="wrap section legal">
<p class="kicker">Fehler 404</p>
<h1 class="section-title section-title--medium">Diese Seite gibt es nicht</h1>
<p>Vielleicht ist der Link veraltet. <a href="${ctx.home}">Zur Startseite</a></p>
</section>`;

// ---------------------------------------------------------------- routes

const SUBJECT = {
  vermittlung: 'Anfrage Konzert oder Workshop',
  unterricht: 'Anfrage Unterricht',
  floete: 'Anfrage Flöte',
  projekte: 'Anfrage Projekt',
  lieder: 'Anfrage Lieder',
};

const THEMA = { vermittlung: 'konzert', unterricht: 'unterricht', floete: 'floete', projekte: 'konzert', lieder: 'anderes' };

const sub = (ctx, key, section) => html`${section({ ...ctx, h: 1 })}${more(ctx, key)}${s.kontakt(ctx, 2, SUBJECT[key], THEMA[key])}`;

// Project page. The frame is ready; the dashed fields are what Yaiza has to
// supply. Later projects (concert, children's book) copy this page.
const fact = (label, value) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`;

const nebenan = (ctx) => html`
<section class="wrap section stack-48 projekt">
<div class="section-head">
<p class="kicker">Projekt</p>
<h1 class="section-title">„Nebenan“</h1>
<p class="lead">${'Musikalische Früherziehung mit Entspannungskurs für Eltern.'}</p>
</div>
<div class="grid-2">
<div class="projekt-photo">${todo('FOTO ODER SKIZZE ZUM PROJEKT')}</div>
<div class="stack-20 prose">
<p>${todo('3–4 SÄTZE: IDEE, FÜR WEN, WAS PASSIERT')}</p>
<dl class="facts">
${fact('Für wen', todo('ZIELGRUPPE, ALTER'))}
${fact('Format', todo('KONZERT, WORKSHOP, REIHE …'))}
${fact('Mit', todo('BETEILIGTE, PARTNER'))}
${fact('Stand', '3. Preis im Wettbewerb „Unternehmen: Musik“ 2026 der Hochschule für Musik Detmold, verliehen am 4. Dezember 2026.')}
</dl>
</div>
</div>
</section>
${s.kontakt(ctx, 2, 'Anfrage „Nebenan“')}`;

export const pages = [
  {
    path: '',
    variant: 'multi',
    title: `${NAME} – Musikvermittlerin, Musikpädagogin, Flötistin`,
    description: 'Konzerte für Kinder und Erwachsene, Musikunterricht für die Kleinsten und Flöte vom Solo bis zum Orchester. Termine, Projekte und Kontakt.',
    schema: () => [personSchema(), ...eventSchemas()],
    body: (ctx) => html`${s.hero(ctx)}${s.termineSection({ ...ctx, h: 2 })}${s.bereiche(ctx)}${s.belege({ ...ctx, h: 2 })}${s.kontakt(ctx, 2)}`,
  },
  {
    path: 'termine/',
    variant: 'multi',
    title: `Termine – ${NAME}`,
    description: 'Kommende Konzerte, Workshops und Auftritte von Yaiza Fenollar Baenas, zum Speichern im eigenen Kalender.',
    schema: () => eventSchemas(),
    body: (ctx) => html`${s.terminePage({ ...ctx, h: 1 })}${more(ctx, 'termine')}${s.kontakt(ctx, 2)}`,
  },
  {
    path: 'kontakt/',
    variant: 'multi',
    title: `Kontakt – ${NAME}`,
    description: 'Anfragen für Konzerte, Workshops und Unterricht: Nachricht schreiben, E-Mail oder Instagram.',
    noKontakt: true,
    body: (ctx) => s.kontaktPage(ctx),
  },
  {
    path: 'musikvermittlung/',
    variant: 'multi',
    title: `Musikvermittlung – ${NAME}`,
    description: 'Konzerte, die Geschichten erzählen: Kinderkonzerte, Konzertgestaltung, Moderation und Workshops für Kinder, Familien und Erwachsene.',
    body: (ctx) => sub(ctx, 'vermittlung', s.vermittlung),
  },
  {
    path: 'unterricht/',
    variant: 'multi',
    title: `Unterricht – ${NAME}`,
    description: 'Eltern-Kind-Kurse, Musikalische Früherziehung, Kinderchor, Blockflöte und Querflöte, Kindermusiktheater und Ferienprogramme.',
    body: (ctx) => sub(ctx, 'unterricht', s.unterricht),
  },
  {
    path: 'floete/',
    variant: 'multi',
    title: `Flöte – ${NAME}`,
    description: 'Von der Soloflöte bis zum Blasorchester und Sinfonieorchester, von der Kammermusik bis zur Jam Session und Performance.',
    body: (ctx) => sub(ctx, 'floete', s.floete),
  },
  {
    path: 'projekte/',
    variant: 'multi',
    title: `Weitere Projekte – ${NAME}`,
    description: 'Solistin mit Orchester, Workshops für Erwachsene und Kinder, Ferienprojekte und Performances.',
    body: (ctx) => sub(ctx, 'projekte', s.projekte),
  },
  {
    path: 'lieder/',
    variant: 'multi',
    title: `Kinderlieder und Kompositionen – ${NAME}`,
    description: 'Eigene Lieder für Kinder und für Konzerte, oft mit der Ukulele, darunter das Lied vom Müllmonster. Mit Hörbeispielen.',
    body: (ctx) => sub(ctx, 'lieder', s.lieder),
  },
  {
    path: 'ueber-mich/',
    variant: 'multi',
    title: `Über mich und Presse – ${NAME}`,
    description: 'Studium an Dr. Hoch’s Konservatorium Frankfurt, Master Musikvermittlung/Musikmanagement in Detmold, Stipendien, Auszeichnungen und Presseberichte.',
    body: (ctx) => html`${s.ueber({ ...ctx, h: 1 })}${s.presse(ctx, 2)}${more(ctx, 'ueber')}${s.kontakt(ctx, 2)}`,
  },
  {
    path: 'nebenan/',
    variant: 'multi',
    title: `„Nebenan“ – ${NAME}`,
    description: 'Das Projekt „Nebenan“ von Yaiza Fenollar Baenas.',
    noindex: true,
    draft: true, // not built until Yaiza's text is in (DRAFTS=1 node build.mjs shows it)
    body: nebenan,
  },
  {
    path: 'impressum/',
    variant: 'multi',
    title: `Impressum – ${NAME}`,
    description: `Impressum der Website von ${NAME}.`,
    noindex: true,
    noKontakt: true,
    body: impressum,
  },
  {
    path: 'datenschutz/',
    variant: 'multi',
    title: `Datenschutz – ${NAME}`,
    description: `Datenschutzerklärung der Website von ${NAME}.`,
    noindex: true,
    noKontakt: true,
    body: datenschutz,
  },
  {
    path: '404.html',
    variant: 'multi',
    title: `Seite nicht gefunden – ${NAME}`,
    description: 'Diese Seite gibt es nicht.',
    noindex: true,
    noKontakt: true,
    body: notFound,
  },
  // Entwürfe für später, nur mit DRAFTS=1 gebaut.
  ...zukunft,
];
