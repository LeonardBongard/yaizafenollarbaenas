#!/usr/bin/env node
// Renders a local HTML file to one big image, for review boards.
//   node tests/render-board.mjs docs/gate-1/board.html docs/gate-1/board.jpg [width]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const [, , input, output, width = '3840'] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 1200 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve(input)).href, { waitUntil: 'load' });
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
const type = output.endsWith('.png') ? 'png' : 'jpeg';
await page.screenshot({ path: output, fullPage: true, type, ...(type === 'jpeg' ? { quality: 86 } : {}) });
console.log(output, await page.evaluate(() => `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`));
await browser.close();
