#!/usr/bin/env node
// Builds the static site into dist/. No dependencies: `node build.mjs`.

import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { site, areas } from './src/data/site.mjs';
import { focalClasses } from './src/lib/media.mjs';
import { shell } from './src/layout.mjs';
import { pages } from './src/pages.mjs';
import { upcoming } from './src/lib/termine.mjs';
import { calendar } from './src/lib/ics.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = process.env.DIST ? join(ROOT, process.env.DIST) : join(ROOT, 'dist');
// Path of the site below its host, e.g. "/yaizafenollarbaenas/" on GitHub
// Pages or "/" on its own domain. Only the 404 page needs it; all other links
// are relative, so the site works at any address.
const BASE = `${new URL(site.url).pathname.replace(/\/$/, '')}/`;

const hashed = (name, ext, content) =>
  `assets/${name}.${createHash('sha256').update(content).digest('hex').slice(0, 10)}.${ext}`;

function context(page) {
  const is404 = page.path === '404.html';
  const depth = page.path.split('/').length - 1;
  const root = is404 ? BASE : '../'.repeat(depth);
  const one = page.variant === 'one';
  const href = (key) => {
    const area = areas.find((a) => a.key === key);
    if (!area) throw new Error(`Unbekannter Bereich: ${key}`);
    if (one) return `#${area.id}`;
    // Pages without a contact section (legal pages) link to the one on the start page.
    if (area.samePage) {
      if (!page.noKontakt || page.path === 'kontakt/') return `#${area.hash}`;
      return `${root}kontakt/`;
    }
    const hash = area.hash ? `#${area.hash}` : '';
    // A link to a section of the page we are on stays on the page.
    if (area.page === page.path && hash) return hash;
    return `${root}${area.page}${hash}` || './';
  };
  // Link to one item (by id) inside an area.
  const anchor = (key, id) => {
    const area = areas.find((a) => a.key === key);
    return one || area.page === page.path ? `#${id}` : `${root}${area.page}#${id}`;
  };
  return { root, path: page.path, variant: page.variant, home: one ? '#start' : root || './', href, anchor };
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'assets'), { recursive: true });
cpSync(join(ROOT, 'public'), DIST, { recursive: true, filter: (src) => !/\/\.(DS_Store|_.*)$/.test(src) });

// 1. Render every page body. This also collects the focal-point classes.
const live = pages.filter((p) => !p.draft || process.env.DRAFTS);
const rendered = live.map((page) => {
  const ctx = context(page);
  return { page, ctx, body: page.body(ctx) };
});

// 2. Stylesheet and script, named after their content so they can be cached forever.
const focalCss = [...focalClasses].sort().map(([cls, decl]) => `.${cls}{${decl}}`).join('\n');
const css = `${readFileSync(join(ROOT, 'src/styles/main.css'), 'utf8')}\n/* focal points */\n${focalCss}\n`;
const js = readFileSync(join(ROOT, 'src/js/site.js'), 'utf8');
const assets = { css: hashed('site', 'css', css), js: hashed('site', 'js', js) };
writeFileSync(join(DIST, assets.css), css);
writeFileSync(join(DIST, assets.js), js);

// 3. Wrap the bodies in the page shell and write them.
for (const { page, ctx, body } of rendered) {
  const out = shell({ ...ctx, assets }, { ...page, body, schema: page.schema ? page.schema() : [] }).toString();
  const file = join(DIST, page.path.endsWith('/') || page.path === '' ? `${page.path}index.html` : page.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
}

// 4. Calendar files: one per event, and a feed of everything upcoming.
const coming = upcoming();
mkdirSync(join(DIST, 'termine'), { recursive: true });
for (const t of coming) writeFileSync(join(DIST, 'termine', `${t.id}.ics`), calendar([t]));
writeFileSync(join(DIST, 'termine.ics'), calendar(coming, `${site.name}: Termine`));
// The same dates as data, for agents and other programs.
writeFileSync(
  join(DIST, 'termine.json'),
  `${JSON.stringify({
    name: `${site.name}: Termine`,
    url: `${site.url}/termine/`,
    kalender: `${site.url}/termine.ics`,
    termine: coming.map(({ id, dates, time, title, sub, place, address, status, note, previousDates, link, label }) => ({ id, dates, time, label, title, sub, place, address, status, note, previousDates, link })),
  }, null, 1)}\n`,
);

// 5. Sitemap and robots.txt for search engines.
const indexable = live.filter((p) => !p.noindex);
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable
    .map((p) => `  <url><loc>${site.url}/${p.path}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(join(DIST, '.nojekyll'), '');

console.log(`${live.length} Seiten nach dist/ geschrieben (${assets.css}, ${assets.js})`);
