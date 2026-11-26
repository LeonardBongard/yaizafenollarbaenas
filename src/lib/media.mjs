import { readFileSync } from 'node:fs';
import { html } from './html.mjs';
import { icon } from './icons.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/images.json', import.meta.url), 'utf8'));

// Focal points ("62% center") become utility classes, because the site's
// Content Security Policy forbids inline styles. build.mjs writes the CSS for
// every class collected here.
export const focalClasses = new Map();

function focal(pos) {
  if (!pos) return '';
  const [x, y] = pos;
  const out = [];
  if (x !== 50) {
    out.push(`ox-${x}`);
    focalClasses.set(`ox-${x}`, `--ox:${x}%`);
  }
  if (y !== 50) {
    out.push(`oy-${y}`);
    focalClasses.set(`oy-${y}`, `--oy:${y}%`);
  }
  return out.join(' ');
}

const entry = (slug) => {
  const e = manifest[slug];
  if (!e) throw new Error(`Bild fehlt im Manifest: ${slug} (python3 scripts/images.py ausführen)`);
  return e;
};

export const largest = (ctx, slug) => {
  const e = entry(slug);
  return `${ctx.root}img/${slug}-${e.widths[e.widths.length - 1]}.jpg`;
};

/**
 * Responsive <picture>: AVIF with JPEG fallback.
 * ratio: "4x5" | "3x2" | "3x4" | "4x3" | "1x1" crops via CSS, pos: [x%, y%].
 */
export function picture(ctx, slug, { alt, sizes, ratio, pos, eager = false }) {
  const e = entry(slug);
  const set = (ext) => e.widths.map((w) => `${ctx.root}img/${slug}-${w}.${ext} ${w}w`).join(', ');
  const fallback = e.widths.find((w) => w >= 800) ?? e.widths[e.widths.length - 1];
  const cls = [ratio && `r-${ratio}`, focal(pos)].filter(Boolean).join(' ');
  return html`<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img src="${ctx.root}img/${slug}-${fallback}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${e.width}" height="${e.height}" alt="${alt}"${cls ? html` class="${cls}"` : ''}${eager ? html` fetchpriority="high"` : html` loading="lazy"`} decoding="async"></picture>`;
}

/** A picture that opens large when activated (plain link without JavaScript). */
export function zoom(ctx, slug, opts) {
  return html`<a class="zoom" href="${largest(ctx, slug)}" data-zoom>${picture(ctx, slug, opts)}<span class="zoom-hint">${icon('expand')}</span><span class="vh"> – Bild vergrößern</span></a>`;
}

export const SIZES = {
  half: '(min-width: 920px) 560px, calc(100vw - 48px)',
  third: '(min-width: 1000px) 360px, (min-width: 660px) calc(50vw - 40px), calc(100vw - 48px)',
  quarter: '(min-width: 1000px) 275px, calc(50vw - 32px)',
  pair: '(min-width: 920px) 270px, calc(50vw - 32px)',
};
