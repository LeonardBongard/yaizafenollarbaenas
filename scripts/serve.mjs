#!/usr/bin/env node
// Local preview of dist/ on http://localhost:4173 (PORT=... to change).
// With --watch the site is rebuilt whenever a file in src/ or public/ changes.

import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, statSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = process.env.DIST ? join(ROOT, process.env.DIST) : join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4173;
const { site } = await import('../src/data/site.mjs');
const BASE = `${new URL(site.url).pathname.replace(/\/$/, '')}/`;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ics': 'text/calendar; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

const build = () => spawnSync(process.execPath, [join(ROOT, 'build.mjs')], { stdio: 'inherit' });

if (!existsSync(DIST)) build();

if (process.argv.includes('--watch')) {
  let timer;
  for (const dir of ['src', 'public']) {
    watch(join(ROOT, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(build, 150);
    });
  }
}

createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  // On GitHub Pages the site lives under /<repository>/. Accept that prefix
  // here too, so pages that use absolute paths (the 404 page) look right locally.
  if (BASE !== '/' && (path === BASE.slice(0, -1) || path.startsWith(BASE))) path = `/${path.slice(BASE.length)}`;
  let file = join(DIST, path);
  // Never serve anything outside dist/.
  if (!file.startsWith(DIST)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      res.writeHead(301, { Location: `${path}/` }).end();
      return;
    }
    file = join(file, 'index.html');
  }
  if (!existsSync(file)) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    createReadStream(join(DIST, '404.html')).pipe(res);
    return;
  }
  // Byte ranges, so that audio can be seeked like on a real web server.
  const size = statSync(file).size;
  const headers = { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Length': size });
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Vorschau: http://localhost:${PORT}/`));
