#!/usr/bin/env node
// Builds the illustrated launch list from docs/launch-audit/spec.mjs:
//
//   docs/launch-audit/index.html   the list, every finding with before/after photo
//   docs/launch-audit/LISTE.md     the same list as a plain table
//
// Photos come from tests/audit-shots.mjs. Usage: node tests/audit-report.mjs

import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findings, groups } from '../docs/launch-audit/spec.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIR = join(ROOT, 'docs/launch-audit');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// **bold** and „quotes“ are the only markup in the spec texts.
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

const SEV = { blocker: ['Blocker', 'Must be done before launch'], should: ['Should', 'Fix before launch if at all possible'], nice: ['Nice', 'Can follow after launch'] };
const STATUS = {
  fixed: ['Patched', 'done in branch v2-launch'],
  yaiza: ['Needs Yaiza', 'only she has the information'],
  leonard: ['Needs Leonard', 'a decision or an action outside the code'],
  prepared: ['Prepared', 'built, switches on when the content arrives'],
};

const img = (f, phase) => {
  const file = `img/${f.id}-${phase}.png`;
  if (!f[phase] || !existsSync(join(DIR, file))) return null;
  const phone = ['phone', 'small'].includes(f[phase].vp);
  return `<img src="${file}" class="${phone ? 'ph' : 'dk'}" alt="">`;
};

const card = (f) => {
  const before = img(f, 'before');
  const after = img(f, 'after');
  const [sev] = SEV[f.sev];
  const [status] = STATUS[f.status];
  const done = f.status === 'fixed' || f.status === 'prepared';
  const right = after
    ? `<figure><figcaption class="post">After${f.afterNote ? ` <small>${rich(f.afterNote)}</small>` : ''}</figcaption>${after}</figure>`
    : done
      ? `<div class="needs done"><b>Patched</b><p>${rich(f.fix)}</p></div>`
      : `<div class="needs ${f.status}"><b>${f.status === 'yaiza' ? 'Waiting for Yaiza' : 'Waiting for Leonard'}</b><p>${rich(f.needs || f.fix)}</p></div>`;
  const left = before
    ? `<figure><figcaption class="pre">Before${f.beforeNote ? ` <small>${rich(f.beforeNote)}</small>` : ''}</figcaption>${before}</figure>`
    : `<div class="needs none"><b>Nothing to photograph</b><p>${rich(f.beforeNote || 'This point is not visible on the page.')}</p></div>`;
  return `<article class="card sev-${f.sev}">
<div class="meta">
<div class="chips"><span class="id">${f.id}</span><span class="chip ${f.sev}">${sev}</span><span class="chip st-${f.status}">${status}</span></div>
<h3>${rich(f.title)}</h3>
<p class="who">${esc(f.who)}</p>
<p><b>Problem.</b> ${rich(f.problem)}</p>
<p><b>${f.status === 'fixed' || f.status === 'prepared' ? 'Patch.' : 'To do.'}</b> ${rich(f.fix)}</p>
${f.needs && (after || done) ? `<p class="still"><b>Still needed.</b> ${rich(f.needs)}</p>` : ''}
</div>
${left}
${right}
</article>`;
};

const count = (k, v) => findings.filter((f) => f[k] === v).length;
const tile = (n, label, cls = '') => `<div class="tile ${cls}"><b>${n}</b><span>${label}</span></div>`;

const HEAD = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Launch list — Yaiza Fenollar Baenas</title>
<style>
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url(../../public/fonts/bricolage-grotesque-latin-opsz-normal.woff2) format("woff2"); }
@font-face { font-family: "Figtree"; font-weight: 300 900; src: url(../../public/fonts/figtree-latin-wght-normal.woff2) format("woff2"); }
* { box-sizing: border-box; }
body { margin: 0; padding: 48px 56px 80px; background: #FFFFFF; color: #1E1522; font: 21px/1.42 "Figtree", Arial, sans-serif; min-width: 1700px; }
h1, h2, h3, p, figure { margin: 0; }
h1 { font: 800 76px/1 "Bricolage Grotesque", Arial, sans-serif; letter-spacing: -0.03em; }
h1 span { color: #B3124C; }
.sub { font-size: 26px; color: #5A4E5F; margin-top: 14px; max-width: 60em; }
.tiles { display: flex; gap: 16px; margin-top: 32px; flex-wrap: wrap; }
.tile { background: #F5F3F6; padding: 18px 26px; min-width: 190px; }
.tile b { display: block; font: 800 60px/1 "Bricolage Grotesque", Arial, sans-serif; }
.tile span { font-size: 20px; color: #5A4E5F; }
.tile.blocker b { color: #B3124C; } .tile.fixed b { color: #0E5A60; }
.tile.gap { background: none; min-width: 24px; padding: 0; }
h2 { font: 700 46px/1.05 "Bricolage Grotesque", Arial, sans-serif; letter-spacing: -0.02em; margin: 64px 0 6px; display: flex; align-items: center; gap: 16px; }
h2::before { content: ""; width: 12px; height: 44px; background: #B3124C; }
h2 small { font: 600 26px/1 "Figtree", Arial, sans-serif; color: #5A4E5F; }
.lead { color: #5A4E5F; font-size: 23px; margin-bottom: 22px; max-width: 70em; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; }
.card { display: grid; grid-template-columns: minmax(0, 1fr) 580px 580px; gap: 18px; background: #F5F3F6; padding: 20px; border-top: 8px solid #D8CEDB; align-items: start; }
.card.sev-blocker { border-top-color: #B3124C; }
.card.sev-should { border-top-color: #B4470E; }
.meta { display: flex; flex-direction: column; gap: 10px; }
.chips { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.id { font: 800 26px/1 "Bricolage Grotesque", Arial, sans-serif; margin-right: 4px; }
.chip { font-size: 16px; font-weight: 700; padding: 3px 10px; border: 2px solid currentColor; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap; }
.chip.blocker { color: #FFFFFF; background: #B3124C; border-color: #B3124C; }
.chip.should { color: #8A3408; } .chip.nice { color: #5A4E5F; }
.chip.st-fixed, .chip.st-prepared { color: #FFFFFF; background: #0E5A60; border-color: #0E5A60; }
.chip.st-yaiza { color: #6B2FA0; } .chip.st-leonard { color: #1E1522; background: #F2A9C4; border-color: #F2A9C4; }
h3 { font: 700 29px/1.12 "Bricolage Grotesque", Arial, sans-serif; }
.who { color: #5A4E5F; font-size: 18px; font-style: italic; }
.still { color: #6B2FA0; }
figure { display: flex; flex-direction: column; gap: 8px; align-items: center; }
figcaption { align-self: stretch; font-size: 17px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; }
figcaption small { font-weight: 500; text-transform: none; letter-spacing: 0; color: #5A4E5F; }
figcaption.pre { color: #B3124C; } figcaption.post { color: #0E5A60; }
img { display: block; outline: 1px solid #D8CEDB; background: #FFFFFF; }
img.dk { width: 580px; height: auto; }
img.ph { width: 300px; height: auto; }
.needs { align-self: stretch; padding: 18px 20px; border: 3px dashed #6B2FA0; color: #1E1522; display: flex; flex-direction: column; gap: 8px; font-size: 19px; }
.needs b { font: 700 22px/1.1 "Bricolage Grotesque", Arial, sans-serif; color: #6B2FA0; }
.needs.leonard { border-color: #B3124C; } .needs.leonard b { color: #B3124C; }
.needs.none { border: 0; background: #EADFE6; } .needs.none b { color: #5A4E5F; }
.needs.done { border: 3px solid #0E5A60; } .needs.done b { color: #0E5A60; }
.legend { margin-top: 18px; font-size: 19px; color: #5A4E5F; }
</style>
</head>
<body>`;

const header = `<h1>Launch list <span>· what the site can do, and what is still missing</span></h1>
<p class="sub">Yaiza Fenollar Baenas, website v2. ${findings.length} points: the functions built, what was fixed, and what is still missing. “Before” is the base version (tag v2-basis), “after” is branch v2-launch. Pink frames mark the spot.</p>
<div class="tiles">
${tile(findings.length, 'findings')}
${tile(count('sev', 'blocker'), 'blockers', 'blocker')}
${tile(count('sev', 'should'), 'should fix')}
${tile(count('sev', 'nice'), 'nice to have')}
<div class="tile gap"></div>
${tile(count('status', 'fixed') + count('status', 'prepared'), 'patched or prepared', 'fixed')}
${tile(count('status', 'yaiza'), 'need Yaiza')}
${tile(count('status', 'leonard'), 'need Leonard')}
</div>`;

const section = (g) => {
  const items = findings.filter((f) => f.group === g.key);
  if (!items.length) return '';
  return `<h2>${esc(g.title)} <small>${items.length}</small></h2><p class="lead">${rich(g.lead)}</p><div class="grid">${items.map(card).join('\n')}</div>`;
};
const page = (body) => `${HEAD}\n${body}\n</body>\n</html>\n`;

// The whole list on one page, and one page per group for the boards.
writeFileSync(join(DIR, 'index.html'), page(header + groups.map(section).join('\n')));
groups.forEach((g, i) => writeFileSync(join(DIR, `board-${i + 1}-${g.key}.html`), page((i === 0 ? header : '') + section(g))));


const md = `# Launch-Liste

${findings.length} Punkte. Bilder dazu: \`docs/launch-audit/index.html\`.

${groups
    .map((g) => {
      const items = findings.filter((f) => f.group === g.key);
      if (!items.length) return '';
      return `## ${g.title}\n\n| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |\n| --- | --- | --- | --- | --- |\n${items
        .map((f) => `| ${f.id} | ${SEV[f.sev][0]} | ${STATUS[f.status][0]} | ${f.title.replace(/\|/g, '/')} | ${(f.needs || f.fix).replace(/\|/g, '/').replace(/\*\*/g, '')} |`)
        .join('\n')}\n`;
    })
    .join('\n')}`;
writeFileSync(join(DIR, 'LISTE.md'), md);
console.log(`${findings.length} Punkte → docs/launch-audit/index.html, LISTE.md`);
