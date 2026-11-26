// Page shell: <head>, header with navigation, footer.

import { html, raw } from './lib/html.mjs';
import { site, areas } from './data/site.mjs';
import { icon } from './lib/icons.mjs';

// No inline scripts or styles anywhere, no third-party hosts: everything the
// browser loads comes from this site. GitHub Pages cannot send HTTP headers,
// so the policy is delivered as a <meta> tag.
const origin = (u) => (u ? [new URL(u).origin] : []);
const CSP = [
  "default-src 'none'",
  // Own pictures, plus the visitor counter (it is called like an image) if configured.
  ['img-src', "'self'", ...origin(site.analytics.endpoint)].join(' '),
  "style-src 'self'",
  "script-src 'self'",
  "font-src 'self'",
  "media-src 'self'",
  "manifest-src 'self'",
  // Same-origin requests, plus the form service if configured.
  ['connect-src', "'self'", ...origin(site.contact.formEndpoint)].join(' '),
  "base-uri 'none'",
  // The form is sent by script; without script it stays hidden.
  "form-action 'none'",
].join('; ');

const navItems = (ctx) => {
  const keys = areas.map((a) => a.key);
  return keys.map((key) => {
    const area = areas.find((a) => a.key === key);
    const current = ctx.variant === 'multi' && !area.hash && area.page === ctx.path;
    return html`<li><a href="${ctx.href(key)}"${current ? html` aria-current="page"` : ''}>${area.label}</a></li>`;
  });
};

const header = (ctx) => html`
<header class="site-header wrap">
<a class="brand" href="${ctx.home}"${ctx.path === '' && ctx.variant === 'multi' ? html` aria-current="page"` : ''}>${site.name}</a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="hauptnavigation" data-nav-toggle><span data-nav-label>Menü</span></button>
<nav class="site-nav" id="hauptnavigation" aria-label="Hauptnavigation" data-nav>
<ul>${navItems(ctx)}</ul>
</nav>
</header>`;

const footer = (ctx) => html`
<footer class="site-footer">
<div class="wrap footer-top">
<ul class="footer-contact">
<li><a class="icon-link" href="mailto:${site.email}" data-track="mail">${icon('mail')}<span>${site.email}</span></a></li>
<li><a class="icon-link" href="${site.instagram.url}" rel="noopener external" data-track="instagram">${icon('instagram')}<span><span class="vh">Instagram: </span>${site.instagram.handle}</span></a></li>
</ul>
<a class="icon-link to-top" href="#oben">${icon('up')}<span>Nach oben</span></a>
</div>
<div class="wrap footer-grid">
<span>© ${site.year} ${site.name}</span>
<span class="footer-credits">${site.credits}</span>
<ul class="footer-links">
<li><a href="${ctx.root}impressum/"${ctx.path === 'impressum/' ? html` aria-current="page"` : ''}>Impressum</a></li>
<li><a href="${ctx.root}datenschutz/"${ctx.path === 'datenschutz/' ? html` aria-current="page"` : ''}>Datenschutz</a></li>
</ul>
</div>
</footer>`;

const jsonLd = (data) => raw(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);

/**
 * page: { title, description, body, noindex?, schema?[] }
 * ctx:  { root, path, variant, home, href(), assets: { css, js } }
 */
export function shell(ctx, page) {
  const canonical = `${site.url}/${ctx.path}`;
  return html`<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
${page.noindex ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${canonical}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${site.url}/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Yaiza Fenollar Baenas, Musikvermittlerin, Musikpädagogin, Flötistin. Foto: Sie spielt Querflöte an einem Mikrofon.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${site.url}/img/og.jpg">
<meta name="theme-color" content="#F5F3F6">
<link rel="icon" href="${ctx.root}favicon.ico" sizes="32x32">
<link rel="icon" href="${ctx.root}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${ctx.root}apple-touch-icon.png">
<link rel="manifest" href="${ctx.root}site.webmanifest">
<link rel="alternate" type="text/calendar" title="Termine als Kalender" href="${ctx.root}termine.ics">
<link rel="alternate" type="application/json" title="Termine als Daten" href="${ctx.root}termine.json">
<link rel="preload" href="${ctx.root}fonts/bricolage-grotesque-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${ctx.root}fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ctx.root}${ctx.assets.css}">
<script src="${ctx.root}${ctx.assets.js}" defer></script>
${(page.schema || []).map(jsonLd)}
</head>
<body id="oben"${site.analytics.endpoint ? html` data-analytics="${site.analytics.endpoint}"` : ''}>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
${header(ctx)}
<main id="inhalt" tabindex="-1">
${page.body}
</main>
${footer(ctx)}
</body>
</html>
`;
}
