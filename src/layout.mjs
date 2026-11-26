// Page shell: <head>, header with navigation, footer.

import { html, raw } from './lib/html.mjs';
import { site, areas } from './data/site.mjs';

// No inline scripts or styles anywhere, no third-party hosts: everything the
// browser loads comes from this site. GitHub Pages cannot send HTTP headers,
// so the policy is delivered as a <meta> tag.
const CSP = [
  "default-src 'none'",
  "img-src 'self'",
  "style-src 'self'",
  "script-src 'self'",
  "font-src 'self'",
  "media-src 'self'",
  // Same-origin requests only; lets audit tools read robots.txt.
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const navItems = (ctx) => {
  // In the multi-page version Presse lives on the Über-mich page.
  const keys = ctx.variant === 'multi'
    ? ['termine', 'vermittlung', 'unterricht', 'floete', 'projekte', 'lieder', 'ueber', 'kontakt']
    : areas.map((a) => a.key);
  return keys.map((key) => {
    const area = areas.find((a) => a.key === key);
    const current = ctx.variant === 'multi' && !area.hash && area.page === ctx.path;
    return html`<li><a href="${ctx.href(key)}"${current ? html` aria-current="page"` : ''}>${area.label}</a></li>`;
  });
};

const header = (ctx) => html`
<header class="site-header wrap">
<a class="brand" href="${ctx.home}"${ctx.path === '' && ctx.variant === 'multi' ? html` aria-current="page"` : ''}>${site.name}</a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="hauptnavigation" data-nav-toggle>Menü</button>
<nav class="site-nav" id="hauptnavigation" aria-label="Hauptnavigation" data-nav>
<ul>${navItems(ctx)}</ul>
</nav>
</header>`;

const footer = (ctx) => html`
<footer class="site-footer">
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
<meta property="og:image:alt" content="Yaiza Fenollar Baenas spielt Querflöte an einem Mikrofon">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F5F3F6">
<link rel="icon" href="${ctx.root}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${ctx.root}fonts/bricolage-grotesque-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${ctx.root}fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ctx.root}${ctx.assets.css}">
<script src="${ctx.root}${ctx.assets.js}" defer></script>
${(page.schema || []).map(jsonLd)}
</head>
<body>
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
