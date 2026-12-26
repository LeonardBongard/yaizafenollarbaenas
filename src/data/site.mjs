// Everything that is the same on every page.

export const site = {
  name: 'Yaiza Fenollar Baenas',
  roles: ['Musikvermittlerin', 'Musikpädagogin', 'Flötistin'],
  // Public address of the site, without a trailing slash. Used for canonical
  // links, the sitemap and social previews. Change it when the domain is decided.
  url: process.env.SITE_URL || 'https://kleineklangmacher.de',
  // Allgemeine Adresse (Fußzeile, Impressum, Datenschutz).
  email: 'info@kleineklangmacher.de',
  // Hierhin gehen Anfragen (Kontaktblock, Kontaktseite, Formular).
  anfrageEmail: 'anfrage@kleineklangmacher.de',
  instagram: { handle: '@kleineklangmacher', url: 'https://www.instagram.com/kleineklangmacher/' },
  year: 2026,
  // Besucherzählung ohne Cookies. Leer = aus. Erwartet die Zähl-Adresse eines
  // GoatCounter-kompatiblen Dienstes, z. B. https://NAME.goatcounter.com/count
  analytics: { endpoint: process.env.ANALYTICS_ENDPOINT || '' },
  // Kontaktformular. Leer = das Formular öffnet das Mailprogramm der Besucherin.
  // Mit Adresse (Formspree, Web3Forms, eigener Dienst …) wird direkt gesendet.
  contact: { formEndpoint: process.env.FORM_ENDPOINT || '' },
  credits:
    'Fotos: Livio Baumgarten (Performance), Caroline Schneider (Dr. Hoch’s Konservatorium, Flambingo-Sinfonie, Müllmonster-Konzert), Silke Gundlach (Sommerserenade), Lisa Tihanyi für Musical Inc. (Musical), © Alte Oper Frankfurt/Salar Baygan (Alte Oper), privat',
};

// The areas of the site. `page` is the folder in the multi-page version,
// `id` the anchor in the one-page version.
export const areas = [
  { key: 'termine', label: 'Termine', id: 'termine', page: 'termine/' },
  { key: 'vermittlung', label: 'Musikvermittlung', id: 'vermittlung', page: 'musikvermittlung/' },
  { key: 'unterricht', label: 'Unterricht', id: 'unterricht', page: 'unterricht/' },
  { key: 'floete', label: 'Flöte', id: 'floete', page: 'floete/' },
  { key: 'projekte', label: 'Projekte', id: 'projekte', page: 'projekte/' },
  { key: 'lieder', label: 'Lieder', id: 'lieder', page: 'lieder/' },
  { key: 'ueber', label: 'Über mich', id: 'ueber', page: 'ueber-mich/' },
  { key: 'presse', label: 'Presse', id: 'presse', page: 'ueber-mich/', hash: 'presse' },
  { key: 'kontakt', label: 'Kontakt', id: 'kontakt', samePage: true, hash: 'kontakt' },
];
