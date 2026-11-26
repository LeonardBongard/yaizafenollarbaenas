// All pages of the site. `path` is the folder below the site root.

import { html } from './lib/html.mjs';
import { site, areas } from './data/site.mjs';
import * as s from './sections.mjs';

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
  jobTitle: site.roles,
  description: 'Musikvermittlerin, Musikpädagogin und Flötistin. Konzerte für Kinder und Erwachsene, Unterricht und Flöte vom Solo bis zum Orchester.',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Dr. Hoch’s Konservatorium, Frankfurt am Main' },
  sameAs: [site.instagram.url],
});

const eventSchemas = () =>
  s.upcoming().flatMap((t) =>
    t.dates.map((date) => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: t.title,
      description: t.sub,
      startDate: date,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: { '@type': 'Place', name: t.place },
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
<p>Diese Website setzt keine Cookies, nutzt keine Analyse- oder Werbedienste und lädt nichts von fremden Servern nach: Schriften, Bilder und Skripte liegen auf dieser Seite selbst.</p>
<h2 class="sub-title">Verantwortliche</h2>
<p>${NAME}<br>${todo('ANSCHRIFT WIE IM IMPRESSUM')}<br>E-Mail: <a href="mailto:${site.email}">${site.email}</a></p>
<h2 class="sub-title">Hosting</h2>
<p>Die Seite wird bei ${todo('HOSTING-ANBIETER')} gehostet. Beim Aufruf verarbeitet der Anbieter technisch notwendige Daten wie die IP-Adresse, den Zeitpunkt des Abrufs und die aufgerufene Seite in Server-Protokollen, um die Seite auszuliefern und Angriffe abzuwehren (Art. 6 Abs. 1 Buchst. f DSGVO).</p>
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

const sub = (ctx, key, section) => html`${section({ ...ctx, h: 1 })}${more(ctx, key)}${s.kontakt(ctx, 2)}`;

export const pages = [
  // ---- multi-page version (the default)
  {
    path: '',
    variant: 'multi',
    title: `${NAME} – Musikvermittlerin, Musikpädagogin, Flötistin`,
    description: 'Konzerte für Kinder und Erwachsene, Musikunterricht für die Kleinsten und Flöte vom Solo bis zum Orchester. Termine, Projekte und Kontakt.',
    schema: () => [personSchema(), ...eventSchemas()],
    body: (ctx) => html`${s.hero(ctx)}${s.termineSection({ ...ctx, h: 2 })}${s.bereiche(ctx)}${s.kontakt(ctx, 2)}`,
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

  // ---- one-page version, as in Yaiza's draft. Kept for comparison until the
  // structure is decided; not indexed by search engines.
  {
    path: 'einseiter/',
    variant: 'one',
    title: `${NAME} – Musikvermittlerin, Musikpädagogin, Flötistin`,
    description: 'Konzerte für Kinder und Erwachsene, Musikunterricht für die Kleinsten und Flöte vom Solo bis zum Orchester.',
    noindex: true,
    body: (ctx) => {
      const c = { ...ctx, h: 2 };
      return html`${s.hero(c)}${s.termineSection(c)}${s.bereiche(c)}${s.vermittlung(c)}${s.unterricht(c)}${s.floete(c)}${s.projekte(c)}${s.lieder(c)}${s.ueber(c)}${s.presse(c)}${s.kontakt(c)}`;
    },
  },
];
