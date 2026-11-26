// Zukunft: Entwürfe für spätere Ausbaustufen. Sie werden nur mit
// `DRAFTS=1 node build.mjs` gebaut und sind nie Teil der veröffentlichten Seite.
// Alles, was Yaiza noch liefern müsste, steht als gestricheltes Feld da:
// hier wird nichts über sie erfunden.

import { html } from './lib/html.mjs';
import { picture, SIZES } from './lib/media.mjs';

const todo = (text) => html`<span class="todo">${text}</span>`;
const banner = (text) => html`<p class="zukunft-banner"><strong>Zukunft, Entwurf.</strong> ${text}</p>`;
const fact = (label, value) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`;

// 1. Programme, die man buchen kann: Fakten und ein Knopf an jedem Programm.
const programm = (ctx, { img, alt, pos, title, text, known = {} }) => html`
<article class="programm">
${picture(ctx, img, { alt, ratio: '4x3', pos, sizes: SIZES.third })}
<div class="stack-10">
<h2 class="sub-title">${title}</h2>
<p>${text}</p>
<dl class="facts facts--tight">
${fact('Für', known.alter || todo('ALTER'))}
${fact('Dauer', todo('MINUTEN'))}
${fact('Besetzung', known.besetzung || todo('WER SPIELT'))}
${fact('Braucht', todo('RAUM, TECHNIK'))}
</dl>
<a class="button" href="${ctx.root}kontakt/?thema=konzert">Dieses Programm anfragen</a>
</div>
</article>`;

const buchbar = (ctx) => html`
<section class="wrap section stack-48">
${banner('Musikvermittlung als Katalog: Jedes Programm sagt, für wen es ist, wie lange es dauert und was es braucht, und hat einen eigenen Anfrage-Knopf.')}
<div class="section-head">
<p class="kicker">Konzerte buchen</p>
<h1 class="section-title">Programme für Ihre Bühne</h1>
<p class="lead">Konzerte, die Geschichten erzählen: für Kinder, für Familien und für Erwachsene.</p>
</div>
<div class="programme">
${programm(ctx, { img: 'muellmonster-konzert', alt: 'Vier kostümierte Musikerinnen und Musiker sitzen mit Ukulele, Besen und Rohren am Bühnenrand', title: 'Das Müllmonster-Konzert', text: 'Kinderkonzert im Ensemble. Seit 2023 unter anderem in der Alten Oper Frankfurt.', known: { besetzung: 'Ensemble' } })}
${programm(ctx, { img: 'wichtelgeschichte', alt: 'Vier Musikerinnen und Musiker in Wichtelkostümen mit Weihnachtsdekoration', title: 'Eine Wichtelgeschichte', text: 'Weihnachtliches Kinderkonzert im Ensemble.', known: { besetzung: 'Ensemble' } })}
${programm(ctx, { img: 'duo-wenjun-qiu', alt: 'Yaiza im blau karierten Kleid neben Wenjun Qiu im Löwenkostüm mit Gitarre', pos: [50, 8], title: 'Im Duo mit Wenjun Qiu', text: 'Gitarre und Gesang: Konzerte für die ganze Familie.', known: { alter: 'die ganze Familie', besetzung: 'Duo' } })}
</div>
</section>`;

// 2. Kursfinder: Eltern sehen auf einen Blick Ort, Alter und Tag und fragen einen Platz an.
const kurs = (ctx, name, alter, ort) => html`<tr>
<th scope="row">${name}</th><td>${alter}</td><td>${ort}</td><td>${todo('TAG, UHRZEIT')}</td>
<td><a class="more-link" href="${ctx.root}kontakt/?thema=unterricht">Platz anfragen<span class="vh">: ${name}, ${ort}</span></a></td>
</tr>`;

const kursfinder = (ctx) => html`
<section class="wrap section stack-48">
${banner('Unterricht als Kursfinder: Welcher Kurs, wo, für welches Alter, an welchem Tag, und ein Knopf, um einen Platz anzufragen. Kurse und Orte stammen aus ihrem Text; Tag und Uhrzeit fehlen noch.')}
<div class="section-head">
<p class="kicker">Pädagogik</p>
<h1 class="section-title">Kurse in deiner Nähe</h1>
</div>
<div class="table-scroll" tabindex="0" role="region" aria-label="Kurse">
<table class="kurse">
<thead><tr><th scope="col">Kurs</th><th scope="col">Alter</th><th scope="col">Ort</th><th scope="col">Wann</th><th scope="col"><span class="vh">Anfragen</span></th></tr></thead>
<tbody>
${kurs(ctx, 'Eltern-Kind-Kurs und Musikalische Früherziehung', '2 bis 6 Jahre', 'Schneppenhausen, Musikzug der SKG')}
${kurs(ctx, 'Eltern-Kind-Kurs und Musikalische Früherziehung', '2 bis 6 Jahre', 'Wixhausen, Sinfonisches Blasorchester der TSG')}
${kurs(ctx, 'Eltern-Kind-Kurs und Musikalische Früherziehung', '2 bis 6 Jahre', 'Bad Nauheim, Musikschule')}
${kurs(ctx, 'Kinderchor', '5 bis 10 Jahre', 'Bad Nauheim, Musikschule')}
${kurs(ctx, 'Blockflöte und Querflöte', 'Anfänger und Fortgeschrittene', 'Schneppenhausen und Wixhausen')}
</tbody>
</table>
</div>
</section>`;

// 3. Flöte zum Hören und Sehen: ein Video oben, Aufnahmen darunter.
const hoeren = (ctx) => html`
<section class="band band--tint">
<div class="wrap section stack-48">
${banner('Flöte zum Hören und Sehen: ein Video ganz oben und zwei, drei Aufnahmen mit demselben Player wie bei den Liedern. Die Dateien liegen auf der Seite selbst, ohne YouTube.')}
<div class="section-head">
<p class="kicker">Bühne</p>
<h1 class="section-title">Flöte</h1>
<p class="lead">Von der Soloflöte bis zum Blasorchester und Sinfonieorchester, von der Kammermusik bis zur Jam Session und Performance.</p>
</div>
<div class="grid-2 grid-2--center">
<div class="video-mock">
${picture(ctx, 'floete-solo', { alt: 'Yaiza spielt Querflöte vor einer Orgel', ratio: '3x2', pos: [50, 30], sizes: SIZES.half })}
<span class="video-play" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg></span>
<span class="video-label">${todo('VIDEO: 1–2 MINUTEN')}</span>
</div>
<div class="stack-10">
<h2 class="sub-title">Aufnahmen</h2>
<ul class="rule-list aufnahmen">
<li><span class="song-play song-play--ink" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg></span><span class="song-text"><strong>Chaminade, Concertino für Flöte</strong><span class="song-meta">mit dem Ascensus Orchester Frankfurt · ${todo('AUFNAHME')}</span></span></li>
<li><span class="song-play song-play--ink" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg></span><span class="song-text"><strong>Filmmusik für „Ammoniten“</strong><span class="song-meta">HIDIC Productions · ${todo('AUFNAHME')}</span></span></li>
<li><span class="song-play song-play--ink" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg></span><span class="song-text"><strong>duo flutare</strong><span class="song-meta">Flöte und Gitarre mit Elisa Anthes · ${todo('AUFNAHME')}</span></span></li>
</ul>
</div>
</div>
</div>
</section>`;

const page = (path, title, body) => ({ path, variant: 'multi', title: `${title} – Zukunft`, description: 'Entwurf für eine spätere Ausbaustufe.', noindex: true, draft: true, noKontakt: true, body });

export const zukunft = [
  page('zukunft/programme/', 'Programme buchen', buchbar),
  page('zukunft/kurse/', 'Kursfinder', kursfinder),
  page('zukunft/floete/', 'Flöte hören', hoeren),
];
