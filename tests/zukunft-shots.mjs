#!/usr/bin/env node
// Fotos der Zukunfts-Entwürfe (DRAFTS=1) für docs/zukunft/. Usage: node tests/zukunft-shots.mjs
import { execFileSync, spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'docs/zukunft/img');
const env = { ...process.env, DRAFTS: '1', DIST: 'tests/.out/dist-zukunft', PORT: '4186' };
execFileSync(process.execPath, [join(ROOT, 'build.mjs')], { env, stdio: 'ignore' });
const server = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs')], { env });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('Vorschau') && r()));
const browser = await chromium.launch();
const shots = [
  ['programme', 'http://localhost:4186/zukunft/programme/', 1360, 'main'],
  ['kurse', 'http://localhost:4186/zukunft/kurse/', 1360, 'main'],
  ['floete', 'http://localhost:4186/zukunft/floete/', 1360, 'main'],
  ['nebenan', 'http://localhost:4186/nebenan/', 1360, 'main > section'],
  ['kurse-phone', 'http://localhost:4186/zukunft/kurse/', 375, 'main'],
  ['ablauf', pathToFileURL(join(ROOT, 'docs/zukunft/ablauf.html')).href, 1700, 'body'],
];
for (const [name, url, width, selector] of shots) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: width < 500 ? 2 : 1 });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  await page.locator(selector).first().screenshot({ path: join(OUT, `${name}.png`) });
  await page.close();
}
await browser.close();
server.kill();
console.log(`${shots.length} Fotos nach docs/zukunft/img/`);
