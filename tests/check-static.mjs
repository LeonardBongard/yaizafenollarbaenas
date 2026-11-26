#!/usr/bin/env node
// Checks the built HTML in dist/ without a browser:
//
//   security   nothing loads from another host; no inline scripts, inline
//              styles or on*-handlers (so the strict CSP holds); CSP present;
//              no target=_blank; no metadata left in images
//   links      every internal link, anchor, image and asset exists
//   a11y       lang set, one <h1>, no skipped heading levels, every image has
//              alt + width + height, every page has a skip link and <main>
//   SEO        unique <title> and description of sensible length, canonical
//              or noindex, sitemap lists exactly the indexable pages
//   content    no placeholder text is left where it would be embarrassing
//
// Usage: node tests/check-static.mjs   (after node build.mjs)

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../src/data/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const BASE = `${new URL(site.url).pathname.replace(/\/$/, '')}/`;

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) || [];
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const ids = new Map(); // file -> Set of ids
for (const f of htmlFiles) ids.set(f, new Set(tags(readFileSync(f, 'utf8'), '[a-z0-9]+').map((t) => attr(t, 'id')).filter(Boolean)));

// Resolve a URL found in `file` to a file in dist/ (or null when external).
function resolve(file, url) {
  if (/^(https?:|mailto:|tel:|webcal:)/.test(url)) return null;
  const [withQuery, hash] = url.split('#');
  const path = withQuery.split('?')[0];
  let target;
  if (path === '') target = file;
  else if (path.startsWith(BASE)) target = join(DIST, path.slice(BASE.length));
  else if (path.startsWith('/')) target = join(DIST, path);
  else target = join(dirname(file), path);
  if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
  return { target, hash };
}

const titles = new Map();
const descriptions = new Map();
const indexable = [];

for (const file of htmlFiles) {
  const where = `/${relative(DIST, file)}`;
  const html = readFileSync(file, 'utf8');

  // ---- security
  const csp = tags(html, 'meta').find((t) => attr(t, 'http-equiv') === 'Content-Security-Policy');
  if (!csp) fail(where, 'Content-Security-Policy fehlt');
  else if (/unsafe-inline|unsafe-eval|\*|https?:/.test(attr(csp, 'content'))) fail(where, 'Content-Security-Policy ist aufgeweicht');
  if (/\sstyle="/.test(html)) fail(where, 'Inline-Style gefunden (CSP)');
  if (/<style\b/.test(html)) fail(where, '<style>-Block gefunden (CSP)');
  if (/\son[a-z]+="/.test(html)) fail(where, 'Inline-Eventhandler gefunden (CSP)');
  for (const s of html.match(/<script\b[^>]*>[\s\S]*?<\/script>/g) || []) {
    const open = s.match(/<script\b[^>]*>/)[0];
    if (!attr(open, 'src') && attr(open, 'type') !== 'application/ld+json') fail(where, 'Inline-Skript gefunden (CSP)');
    if (attr(open, 'type') === 'application/ld+json') {
      try {
        JSON.parse(s.replace(/<\/?script[^>]*>/g, ''));
      } catch {
        fail(where, 'JSON-LD ist kein gültiges JSON');
      }
    }
  }
  if (/target="_blank"/.test(html)) fail(where, 'target="_blank" gefunden');

  // ---- every resource is local and exists
  const resources = [
    ...tags(html, 'img').flatMap((t) => [attr(t, 'src'), ...(attr(t, 'srcset') || '').split(',').map((s) => s.trim().split(' ')[0])]),
    ...tags(html, 'source').flatMap((t) => (attr(t, 'srcset') || '').split(',').map((s) => s.trim().split(' ')[0])),
    ...tags(html, 'script').map((t) => attr(t, 'src')),
    ...tags(html, 'audio').map((t) => attr(t, 'src')),
    ...tags(html, 'link').filter((t) => ['stylesheet', 'icon', 'preload'].includes(attr(t, 'rel'))).map((t) => attr(t, 'href')),
  ].filter(Boolean);
  for (const url of resources) {
    const r = resolve(file, url);
    if (!r) fail(where, `lädt von fremdem Host: ${url}`);
    else if (!existsSync(r.target)) fail(where, `Datei fehlt: ${url}`);
  }

  // ---- links
  for (const a of tags(html, 'a')) {
    const href = attr(a, 'href');
    if (href == null) {
      fail(where, 'Link ohne href');
      continue;
    }
    const r = resolve(file, href);
    if (href.startsWith('webcal:')) {
      const target = href.replace(/^webcal:/, 'https:');
      if (!target.startsWith(`${site.url}/`) || !existsSync(join(DIST, target.slice(site.url.length + 1)))) fail(where, `Kalender-Abo zeigt auf eine Datei, die es nicht gibt: ${href}`);
      continue;
    }
    if (!r) {
      if (href.startsWith('http:')) fail(where, `unverschlüsselter Link: ${href}`);
      if (href.startsWith('http') && !/rel="[^"]*noopener/.test(a)) fail(where, `externer Link ohne rel=noopener: ${href}`);
      continue;
    }
    if (!existsSync(r.target)) fail(where, `Link ins Leere: ${href}`);
    else if (r.hash && r.target.endsWith('.html') && !ids.get(r.target)?.has(r.hash)) fail(where, `Sprungziel fehlt: ${href}`);
  }

  // ---- accessibility basics
  if (!/<html lang="de">/.test(html)) fail(where, 'lang="de" fehlt');
  if (!/<main\b/.test(html)) fail(where, '<main> fehlt');
  if (!/class="skip"/.test(html)) fail(where, 'Sprunglink fehlt');
  if (!/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(html)) fail(where, 'Viewport fehlt oder sperrt das Zoomen');
  const levels = (html.match(/<h[1-6]\b/g) || []).map((h) => Number(h[2]));
  if (levels.filter((l) => l === 1).length !== 1) fail(where, `${levels.filter((l) => l === 1).length} <h1> statt genau einer`);
  levels.forEach((l, i) => {
    if (i && l > levels[i - 1] + 1) fail(where, `Überschriften springen von h${levels[i - 1]} auf h${l}`);
  });
  for (const img of tags(html, 'img')) {
    const src = attr(img, 'src');
    if (attr(img, 'alt') == null) fail(where, `Bild ohne alt: ${src}`);
    // alt="" is right for a decorative picture inside a link that has text.
    else if (attr(img, 'alt') !== '' && attr(img, 'alt').trim().length < 8) fail(where, `alt-Text zu knapp: ${src}`);
    if (!attr(img, 'width') || !attr(img, 'height')) fail(where, `Bild ohne width/height: ${src}`);
  }
  for (const b of tags(html, 'button')) if (!['button', 'submit'].includes(attr(b, 'type'))) fail(where, 'button ohne type');

  // ---- SEO
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const description = attr(tags(html, 'meta').find((t) => attr(t, 'name') === 'description') || '', 'content');
  if (!title) fail(where, 'Titel fehlt');
  else if (title.length > 70) fail(where, `Titel zu lang (${title.length} Zeichen)`);
  if (!description) fail(where, 'Beschreibung fehlt');
  else if (description.length > 165) fail(where, `Beschreibung zu lang (${description.length} Zeichen)`);
  const noindex = /<meta name="robots" content="noindex">/.test(html);
  const canonical = attr(tags(html, 'link').find((t) => attr(t, 'rel') === 'canonical') || '', 'href');
  if (!noindex && !canonical) fail(where, 'weder canonical noch noindex');
  if (!noindex) {
    indexable.push(canonical);
    if (titles.has(title)) fail(where, `Titel doppelt mit ${titles.get(title)}`);
    if (descriptions.has(description)) fail(where, `Beschreibung doppelt mit ${descriptions.get(description)}`);
    titles.set(title, where);
    descriptions.set(description, where);
    if (/class="todo"/.test(html) && !['/lieder/index.html'].includes(where)) fail(where, 'Platzhalter auf einer öffentlichen Seite');
  }
  if (/lorem ipsum/i.test(text(html)) || /\bundefined\b|\[object Object\]|\bNaN\b/.test(text(html))) fail(where, 'verdächtiger Text (undefined, lorem ipsum …)');
}

// ---- sitemap matches the indexable pages
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8').match(/<loc>[^<]+/g).map((l) => l.slice(5));
if (JSON.stringify([...sitemap].sort()) !== JSON.stringify([...indexable].sort())) fail('sitemap.xml', 'listet nicht genau die indexierbaren Seiten');

// ---- stylesheet: no external URLs
for (const f of files.filter((x) => x.endsWith('.css'))) {
  const css = readFileSync(f, 'utf8');
  if (/url\(\s*["']?(https?:)?\/\//.test(css) || /@import/.test(css)) fail(relative(DIST, f), 'lädt von fremdem Host');
  for (const u of css.match(/url\(([^)]+)\)/g) || []) {
    const p = join(dirname(f), u.slice(4, -1).replace(/["']/g, ''));
    if (!existsSync(p)) fail(relative(DIST, f), `Datei fehlt: ${u}`);
  }
}

// ---- images carry no metadata (EXIF starts with "Exif\0\0" in an APP1 block)
for (const f of files.filter((x) => x.endsWith('.jpg'))) {
  if (readFileSync(f).subarray(0, 4096).includes('Exif\0\0')) fail(relative(DIST, f), 'enthält EXIF-Metadaten');
}

const weight = (ext) => files.filter((f) => f.endsWith(ext)).reduce((n, f) => n + statSync(f).size, 0);
console.log(`${htmlFiles.length} Seiten, ${files.length} Dateien · HTML ${(weight('.html') / 1024).toFixed(0)} kB · CSS ${(weight('.css') / 1024).toFixed(0)} kB · JS ${(weight('.js') / 1024).toFixed(0)} kB`);
if (problems.length) {
  console.log(problems.map((p) => `  FEHLER  ${p}`).join('\n'));
  console.log(`\n${problems.length} Problem(e).`);
  process.exit(1);
}
console.log('Alle statischen Prüfungen bestanden.');
