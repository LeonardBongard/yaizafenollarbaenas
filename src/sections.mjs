// The content sections of the site. Each one is used twice: on its own page in
// the multi-page version and as a part of the one-page version. Texts are
// Yaiza's, taken from her draft.

import { html, raw } from './lib/html.mjs';
import { picture, zoom, SIZES } from './lib/media.mjs';
import { dateLabel, todayIso } from './lib/dates.mjs';
import { site } from './data/site.mjs';
import { termine } from './data/termine.mjs';

/** Heading at a computed level, so every page keeps a clean outline. */
const heading = (level, cls, content, id) =>
  html`<h${raw(level)}${id ? html` id="${id}"` : ''} class="${cls}">${content}</h${raw(level)}>`;

/** Kicker, title and lead that open a section. */
const sectionHead = (ctx, { kicker, title, lead, id }) => html`
<div class="section-head">
<p class="kicker">${kicker}</p>
${heading(ctx.h, 'section-title', title, id)}
${lead ? html`<p class="lead">${lead}</p>` : ''}
</div>`;

const figure = (ctx, { img, alt, ratio, pos, title, text, sizes = SIZES.third }) => html`
<figure class="card">
${zoom(ctx, img, { alt, ratio, pos, sizes })}
<figcaption><strong>${title}</strong>${text ? html`<span>${text}</span>` : ''}</figcaption>
</figure>`;

// ---------------------------------------------------------------- Start

export const hero = (ctx) => html`
<section class="wrap hero" id="start">
<div class="hero-grid">
<div class="hero-text">
<h1 class="hero-name">Yaiza<br>Fenollar<br><span class="accent">Baenas</span></h1>
<p class="hero-roles"><span>Musikvermittlerin</span><span class="accent" aria-hidden="true">/</span><span>Musikpädagogin</span><span class="accent" aria-hidden="true">/</span><span>Flötistin</span></p>
<p class="hero-intro">Ich gestalte Konzerte, entwickle eigene Musikprojekte, unterrichte Kleine und Große und spiele Flöte, vom Solo bis zum Orchester.</p>
<a class="button" href="${ctx.href('kontakt')}">Kontakt aufnehmen</a>
</div>
${zoom(ctx, 'hero-floete-mikrofon', { alt: 'Yaiza Fenollar Baenas spielt Querflöte an einem Mikrofon', ratio: '4x5', pos: [62, 50], sizes: SIZES.half, eager: true })}
</div>
</section>`;

export const upcoming = (today = todayIso()) =>
  termine
    .map((t) => ({ ...t, until: t.dates[t.dates.length - 1], label: dateLabel(t.dates, t.time) }))
    .filter((t) => t.until >= today)
    .sort((a, b) => a.dates[0].localeCompare(b.dates[0]));

export const termineSection = (ctx) => {
  const list = upcoming();
  return html`
<section class="wrap termine">
<div class="section-head section-head--tight">
<p class="kicker">Demnächst</p>
${heading(ctx.h, 'section-title section-title--small', 'Termine', 'termine')}
</div>
<ul class="termine-list" data-termine>
${list.map(
    (t) => html`<li data-until="${t.until}">
<span class="termin-date">${t.dates.length === 1 ? html`<time datetime="${t.dates[0]}">${t.label}</time>` : t.label}</span>
<span class="termin-what"><strong>${t.title}</strong>${t.sub ? html`<span>${t.sub}</span>` : ''}</span>
<span class="termin-place">${t.place}</span>
</li>`,
  )}
</ul>
<p class="termine-empty"${list.length ? html` hidden` : ''} data-termine-empty>Im Moment stehen keine öffentlichen Termine an. Für Konzerte, Workshops oder Unterricht <a href="${ctx.href('kontakt')}">schreib mir gern</a>.</p>
</section>`;
};

const tile = (ctx, { key, img, alt, pos, title, text }) => html`
<a class="tile" href="${ctx.href(key)}">
${picture(ctx, img, { alt, ratio: '4x5', pos, sizes: SIZES.third })}
<span class="tile-text"><strong>${title}</strong><span>${text}</span></span>
</a>`;

export const bereiche = (ctx) => html`
<section class="band band--tint bereiche" aria-label="Bereiche">
<div class="wrap">
<div class="tiles">
${tile(ctx, { key: 'vermittlung', img: 'flambingo-sinfonie', alt: 'Yaiza im pinken Kostüm bei einem Kinderkonzert', pos: [70, 50], title: 'Musikvermittlung', text: 'Kinderkonzerte, Konzertgestaltung, Moderation und Workshops' })}
${tile(ctx, { key: 'unterricht', img: 'unterricht-garten', alt: 'Kinder laufen bei einem Musikspiel im Garten an einem Seil', pos: [60, 50], title: 'Unterricht', text: 'Musikalische Früherziehung, Musiktheater und Flöte' })}
${tile(ctx, { key: 'floete', img: 'orchester-piccolo', alt: 'Yaiza spielt Piccolo im Orchester', pos: [20, 50], title: 'Flöte', text: 'Solo, Duo, Kammermusik, Orchester und Jam Sessions' })}
${ctx.variant === 'multi'
    ? html`
${tile(ctx, { key: 'projekte', img: 'projekt-performance', alt: 'Performance in einem Betonraum: Yaiza spielt Flöte neben einer liegenden Performerin', pos: [40, 50], title: 'Weitere Projekte', text: 'Solistin mit Orchester, Workshops für Erwachsene und Kinder, Performances' })}
${tile(ctx, { key: 'lieder', img: 'lieder-ukulele', alt: 'Yaiza lacht mit Ukulele am Mikrofon', pos: [50, 20], title: 'Eigene Lieder', text: 'Kinderlieder und Kompositionen, oft mit der Ukulele' })}
${tile(ctx, { key: 'ueber', img: 'portrait', alt: 'Porträt von Yaiza Fenollar Baenas', pos: [50, 20], title: 'Über mich', text: 'Studium, Stipendien und Presse' })}`
    : ''}
</div>
</div>
</section>`;

// ---------------------------------------------------------------- Musikvermittlung

export const vermittlung = (ctx) => html`
<section class="band band--night">
<div class="wrap stack-56">
${sectionHead(ctx, { kicker: 'Konzertgestaltung', title: 'Musikvermittlung', id: 'vermittlung', lead: 'Konzerte, die Geschichten erzählen: für Kinder, für Familien und für Erwachsene.' })}

<div class="grid-2 grid-2--center">
${zoom(ctx, 'llorona', { alt: 'Szene aus El Duelo de la Llorona: Yaiza kniet im blauen Kleid mit einem weißen Tuch auf der Bühne', ratio: '3x2', sizes: SIZES.half })}
<div class="feature">
${heading(ctx.h + 1, 'feature-title', html`<span lang="es">El Duelo de la Llorona</span>`)}
<p class="feature-sub">Das Trauern der Weinenden</p>
<p>Mein Abschlusskonzert in Elementarer Musikpädagogik, konzipiert und erarbeitet gemeinsam mit Mónica Hernández. Aufgeführt am 14. Juni 2024 im Clara Schumann Saal, Dr. Hoch’s Konservatorium Frankfurt.</p>
<p>Im Mittelpunkt stehen die fünf Phasen der Trauer. Aus dem Volkslied „<span lang="es">La Llorona</span>“ wurden fünf Szenen, eine für jede Phase. In jeder Szene erklingt das Lied in einem anderen Genre, passend zur jeweiligen Trauerphase.</p>
</div>
</div>

<div class="grid-2 grid-2--center">
<div class="feature">
${heading(ctx.h + 1, 'feature-title', 'Flöte, Licht und Malerei')}
<p class="feature-sub">Mein Abschlusskonzert Querflöte als 360-Grad-Konzert</p>
<p>Das Publikum sitzt rund um die Musik, liegt oder bewegt sich durch den Raum. Zu „Mnemosyne“ von Marlene A. Jacobs malte die Künstlerin Valeria Fernández live, was sie in der Musik hörte.</p>
<p>28. März 2025, Engelbert Humperdinck Saal, Dr. Hoch’s Konservatorium Frankfurt. Klasse Delphine Roche.</p>
</div>
<div class="pair">
${zoom(ctx, 'licht-lichterkreis', { alt: 'Yaiza spielt barfuß Flöte in einem Kreis aus Lichtern unter einem projizierten Sternenhimmel', ratio: '3x4', sizes: SIZES.pair })}
${zoom(ctx, 'licht-malerei', { alt: 'Yaiza spielt Flöte im Lichterkreis, daneben malt eine Künstlerin an einer Staffelei', ratio: '3x4', sizes: SIZES.pair })}
</div>
</div>

<div class="cards">
${figure(ctx, { img: 'flambingo-sinfonie', alt: 'Yaiza staunt im pinken Kostüm bei einem Kinderkonzert', ratio: '4x3', pos: [70, 30], title: 'Die Flambingo-Sinfonie', text: 'Mehrere Flamingos, ein Bingo-Spiel und am Ende ein gemeinsames Konzert. Dr. Hoch’s Konservatorium, 2022.' })}
${figure(ctx, { img: 'muellmonster-konzert', alt: 'Vier kostümierte Musikerinnen und Musiker sitzen mit Ukulele, Besen und Rohren am Bühnenrand', ratio: '4x3', title: 'Das Müllmonster-Konzert', text: 'Kinderkonzert im Ensemble. Seit 2023 unter anderem in der Alten Oper Frankfurt (Fratopia, Kindertag), an Dr. Hoch’s Konservatorium (Musikmonat Mai, Tag der offenen Tür) und beim Musikfestival in Alzenau, November 2025.' })}
${figure(ctx, { img: 'wichtelgeschichte', alt: 'Vier Musikerinnen und Musiker in Wichtelkostümen mit Weihnachtsdekoration', ratio: '4x3', title: 'Eine Wichtelgeschichte', text: 'Weihnachtliches Kinderkonzert im Ensemble. Dr. Hoch’s Konservatorium, Dezember 2023.' })}
${figure(ctx, { img: 'mittendrin', alt: 'Blick aus dem Publikum auf ein Kinderkonzert mit pinken Regenschirmen', ratio: '4x3', title: 'Mittendrin', text: 'Konzerte zum Mitmachen, ganz nah am Publikum' })}
${figure(ctx, { img: 'duo-wenjun-qiu', alt: 'Yaiza im blau karierten Kleid neben Wenjun Qiu im Löwenkostüm mit Gitarre', ratio: '4x3', pos: [50, 8], title: 'Im Duo mit Wenjun Qiu', text: html`Gitarre und Gesang: Konzerte für die ganze Familie, hier zu unserem Cover von „<span lang="en">Somewhere Over the Rainbow</span>“.` })}
${figure(ctx, { img: 'moderation', alt: 'Yaiza moderiert eine Konzerteinführung vor einer Projektion', ratio: '4x3', pos: [80, 50], title: 'Moderation', text: 'Konzerteinführung für das Monet Quintett, Hochschule für Musik Detmold, Oktober 2026' })}
</div>
</div>
</section>`;

// ---------------------------------------------------------------- Unterricht

const offer = (title, text) => html`<li><strong>${title}</strong><span>${text}</span></li>`;

const thumb = (ctx, img, alt, pos) => zoom(ctx, img, { alt, ratio: '3x4', pos, sizes: SIZES.quarter });

export const unterricht = (ctx) => html`
<section class="wrap section stack-48">
${sectionHead(ctx, { kicker: 'Pädagogik', title: 'Unterricht', id: 'unterricht', lead: 'Musik beginnt mit Bewegung, Stimme und Spiel. So unterrichte ich Kinder vom ersten Kurs bis zur eigenen Aufführung.' })}
<div class="grid-2">
${zoom(ctx, 'unterricht-garten', { alt: 'Kinder gehen bei einem Musikspiel im Garten an einem Seil im Kreis, Yaiza leitet an', ratio: '4x3', sizes: SIZES.half })}
<ul class="rule-list offers">
${offer('Eltern-Kind-Kurse und Musikalische Früherziehung', 'Für Kinder von 2 bis 6 Jahren. Beim Musikzug der SKG Schneppenhausen, beim Sinfonischen Blasorchester der TSG Wixhausen und an der Musikschule Bad Nauheim.')}
${offer('Kinderchor', 'Für Kinder von 5 bis 10 Jahren an der Musikschule Bad Nauheim.')}
${offer('Blockflöte und Querflöte', 'Für Anfänger und Fortgeschrittene, in Schneppenhausen und Wixhausen.')}
${offer('Kindermusiktheater', 'Aufführungen für die ganze Familie, im Duo oder im Ensemble. Sprechen Sie mich an, ich schlage gern ein Konzept vor.')}
${offer('Ferienprogramme', html`Zum Beispiel einwöchige Workshops mit Aufführung für die Familien, für Kinder verschiedener Altersstufen (siehe <a href="${ctx.href('projekte')}">Projekte</a>: „Der Rattenfänger von Hameln“).`)}
</ul>
</div>
<div class="stack-16">
${heading(ctx.h + 1, 'sub-title', 'Aus dem Unterricht')}
<div class="thumbs">
${thumb(ctx, 'unterricht-xylophone', 'Xylophone und Metallophone liegen an einem blauen Tuch auf dem Boden')}
${thumb(ctx, 'unterricht-boomwhacker-malen', 'Zwei Kinder malen Boomwhackers aus, daneben stehen die bunten Röhren mit Tüchern')}
${thumb(ctx, 'unterricht-klangbausteine', 'Bunte Klangbausteine neben handgeschriebenen Rhythmuskarten')}
${thumb(ctx, 'unterricht-congas', 'Kinderhände spielen auf zwei Congas')}
${thumb(ctx, 'unterricht-lucy', 'Handpuppe, Trommeln mit Reis, ein Korb voller Eier und eine Ukulele', [50, 30])}
${thumb(ctx, 'unterricht-tuecherfluss', 'Kuscheltiere sitzen an einem Fluss aus blauen, grünen und lila Tüchern')}
${thumb(ctx, 'unterricht-mauseohren', 'Ein Kind klebt Mauseohren aus Papier an einen Haarreif')}
${thumb(ctx, 'unterricht-luftpolster', 'Kinder drücken mit grün bemalten Händen auf Luftpolsterfolie')}
</div>
<p class="note">Im Unterricht wird gespielt, gemalt, gebastelt, getrommelt und gesungen. Bei den ganz Kleinen immer dabei: meine Begleiterin Lucy, die Handpuppe.</p>
</div>
</section>`;

// ---------------------------------------------------------------- Flöte

export const floete = (ctx) => html`
<section class="band band--tint">
<div class="wrap section stack-48">
${sectionHead(ctx, { kicker: 'Bühne', title: 'Flöte', id: 'floete', lead: 'Von der Soloflöte bis zum Blasorchester und Sinfonieorchester, von der Kammermusik bis zur Jam Session und Performance.' })}
<div class="cards cards--wide">
${figure(ctx, { img: 'floete-solo', alt: 'Yaiza spielt Querflöte vor einer Orgel', ratio: '1x1', pos: [50, 30], title: 'Solo', text: 'Stipendiatenkonzert des Richard-Wagner-Stipendiums, Dr. Hoch’s Konservatorium, Februar 2024' })}
${figure(ctx, { img: 'orchester-piccolo', alt: 'Blick in die Holzbläser eines Orchesters, Yaiza am Piccolo', ratio: '1x1', pos: [18, 50], title: 'Orchester', text: 'Flöte und Piccolo im sinfonischen Orchester (Alte Oper Frankfurt, 2024)' })}
${figure(ctx, { img: 'floete-performance', alt: 'Yaiza spielt barfuß Flöte in einem Raum aus Beton', ratio: '1x1', pos: [50, 30], title: 'Performance', text: 'Offenbach, August 2023' })}
${figure(ctx, { img: 'floete-jam', alt: 'Yaiza am Mikrofon neben zwei Saxofonen im blauen Bühnenlicht', ratio: '1x1', pos: [30, 50], title: 'Jam Sessions', text: 'Flöte und Gesang, frei und mit Band' })}
${figure(ctx, { img: 'floete-musical', alt: 'Yaiza spielt mit Kopfhörern Flöte im Musicalorchester', ratio: '1x1', pos: [70, 50], title: 'Musical', text: html`„<span lang="en">Jekyll &amp; Hyde</span>“ im Orchester des Vereins Musical Inc., Juni 2026` })}
${figure(ctx, { img: 'floete-blasorchester', alt: 'Yaiza spielt Flöte im Freien, neben ihr Hartmut Opfermann am Vibrafon, im Hintergrund Publikum', ratio: '1x1', pos: [50, 12], title: 'Blasorchester', text: 'Sommerserenade „Sommernacht, Musik und Wein“ mit dem Sinfonischen Blasorchester der TSG Wixhausen, Juli 2025. Am Vibrafon: Hartmut Opfermann.' })}
${figure(ctx, { img: 'floete-studio', alt: 'Yaiza mit Flöte und Kopfhörern im Tonstudio, neben ihr Nils Nikoleizig am Mischpult', ratio: '1x1', title: 'Studio', text: 'Filmmusik für „Ammoniten – Schönheit gebannt in Stein“ (HIDIC Productions), aufgenommen mit Nils Nikoleizig' })}
${figure(ctx, { img: 'duo-flutare', alt: 'Yaiza mit Flöte und Elisa Anthes mit Gitarre', ratio: '1x1', title: 'duo flutare', text: 'Flöte und Gitarre mit Elisa Anthes' })}
</div>
</div>
</section>`;

// ---------------------------------------------------------------- Weitere Projekte

export const projekte = (ctx) => html`
<section class="wrap section stack-48">
${sectionHead(ctx, { kicker: 'Außerdem', title: 'Weitere Projekte', id: 'projekte', lead: 'Solistin mit Orchester, Workshops für Erwachsene und Kinder, Performances.' })}
<div class="cards cards--wide">
${figure(ctx, { img: 'projekt-solistin-plakat', alt: 'Konzertplakat des Ascensus Orchesters Frankfurt mit Yaiza Fenollar Baenas als Solistin', ratio: '4x3', title: 'Solistin mit Orchester', text: 'Chaminade, Concertino für Flöte, mit dem Ascensus Orchester Frankfurt. 14. Juli 2023, Clara-Schumann-Saal, Dr. Hoch’s Konservatorium.' })}
${figure(ctx, { img: 'projekt-boomwhackers', alt: 'Ankündigung des Workshops Boomwhackers beim DTB-Musikkongress mit einem Porträt von Yaiza', ratio: '4x3', pos: [50, 30], title: 'Workshop für Erwachsene', text: '„Boomwhackers – eine ozeanische Reise mit gestimmten Percussionsröhren“, DTB-Musikkongress, Frankfurt, September 2024.' })}
${figure(ctx, { img: 'projekt-performance', alt: 'Performance in einem Betonraum: Yaiza spielt Flöte neben einer liegenden Performerin', ratio: '4x3', title: 'Performance', text: 'Musik und Bewegung im Raum, mit der Musikerin und Performerin Aisling Hayes. Offenbach, August 2023.' })}
${figure(ctx, { img: 'projekt-ferienworkshop-flyer', alt: 'Flyer des Workshops Musikalische Früherziehung in den Osterferien in Wixhausen', ratio: '4x3', pos: [50, 0], title: 'Ferienworkshop für Kinder', text: 'Einwöchiges Musiktheater mit Aufführung für die Familien: „Der Rattenfänger von Hameln“ beim Sinfonischen Blasorchester der TSG Wixhausen, gemeinsam mit Mónica Hernández, April 2024.' })}
${figure(ctx, { img: 'projekt-sommerklaenge', alt: 'Von Kindern gemaltes Plakat zum Konzert SommerKlänge an der Musikschule Bad Nauheim', ratio: '4x3', title: 'SommerKlänge', text: 'Ferienprojekt an der Musikschule Bad Nauheim, gemeinsam mit Sachli Gertler: 40 Kinder erarbeiten in fünf Tagen ein einstündiges Konzert. Juli 2026.' })}
${figure(ctx, { img: 'projekt-alte-oper-workshop', alt: 'Bunte Tücher, eine Trommel, eine Rassel und ein Becken liegen im Kreis auf einem roten Teppich', ratio: '4x3', title: 'Kinderworkshop zur Matinee, Alte Oper Frankfurt', text: 'Während die Eltern die Matinee „Mein Lieblingsstück“ hören, mache ich mit den Kindern einen Musikworkshop. Drei- bis viermal im Jahr.' })}
</div>
</section>`;

// ---------------------------------------------------------------- Lieder

// Hörbeispiele. Sobald eine Aufnahme da ist: Datei nach public/audio/ legen
// und hier `src: 'audio/dateiname.mp3'` ergänzen, dann erscheint ein Player.
export const songs = [
  { title: 'Müll für alle' },
  { title: html`<span class="todo">TITEL</span> aus „<span lang="en">Strengthening Families</span>“` },
  { title: 'Ich bin ein Ukulele' },
];

const song = (ctx, s) => html`<li class="song">
<span class="song-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg></span>
<span class="song-text"><strong>${s.title}</strong>${s.src ? html`<audio controls preload="none" src="${ctx.root}${s.src}"></audio>` : html`<span>Hörbeispiel folgt</span>`}</span>
</li>`;

export const lieder = (ctx) => html`
<section class="band band--accent">
<div class="wrap grid-2 grid-2--center grid-2--gap48">
<div class="stack-18">
<p class="kicker">Eigene Lieder</p>
${heading(ctx.h, 'section-title', 'Kinderlieder und Kompositionen', 'lieder')}
<p class="lead lead--narrow">Ich schreibe Lieder für Kinder und für meine Konzerte, oft mit der Ukulele. Am bekanntesten ist das Lied vom Müllmonster aus dem Müllmonster-Konzert.</p>
<p class="lead lead--narrow">Für das US-amerikanische Programm „<span lang="en">Strengthening Families</span>“ habe ich die Lieder von Jaynie Brown vom Englischen ins Spanische übersetzt und eingesungen. Aufnahme: Nils Nikoleizig.</p>
<div class="songs">
${heading(ctx.h + 1, 'sub-title', 'Hörbeispiele')}
<ul class="rule-list">
${songs.map((s) => song(ctx, s))}
</ul>
</div>
</div>
<div class="pair pair--end">
${zoom(ctx, 'lieder-ukulele', { alt: 'Yaiza lacht mit Ukulele am Mikrofon', ratio: '4x5', pos: [50, 20], sizes: SIZES.pair })}
${zoom(ctx, 'lieder-muellmonster', { alt: 'Yaiza sitzt im Müllmonster-Kostüm vor Kindern, daneben hält eine Kollegin ein Schild hoch', ratio: '4x5', sizes: SIZES.pair })}
</div>
</div>
</section>`;

// ---------------------------------------------------------------- Über mich

export const ueber = (ctx) => html`
<section class="wrap section">
<div class="grid-2 grid-2--gap56 grid-2--380">
<div class="portraits">
${zoom(ctx, 'portrait', { alt: 'Porträt von Yaiza Fenollar Baenas', ratio: '4x5', pos: [50, 20], sizes: '(min-width: 920px) 330px, 55vw' })}
<figure class="mini">
${zoom(ctx, 'erste-toene', { alt: 'Yaiza als Kind mit Querflöte', ratio: '3x4', pos: [50, 30], sizes: '(min-width: 920px) 215px, 36vw' })}
<figcaption>Die ersten Töne</figcaption>
</figure>
</div>
<div class="stack-20 prose">
<p class="kicker">Über mich</p>
${heading(ctx.h, 'section-title section-title--medium', 'Musik machen und Musik weitergeben', 'ueber')}
<p>Ich bin Yaiza Fenollar Baenas, Musikvermittlerin, Musikpädagogin und Flötistin. An Dr. Hoch’s Konservatorium in Frankfurt habe ich Elementare Musikpädagogik bei Heike Deubel und Birgit Herwig studiert, Querflöte bei Delphine Roche. Meinen Bachelor habe ich mit Auszeichnung (1,3) abgeschlossen.</p>
<p>Zurzeit studiere ich im Master Musikvermittlung/Musikmanagement in Detmold. Auf der Bühne bin ich solistisch, im duo flutare, in Kammermusik und Orchester und in Jam Sessions zu hören.</p>
<p>Ehrenamtlich engagiere ich mich im Jugendteam des Sinfonischen Blasorchesters der TSG Wixhausen und als Jugendansprechpartnerin im Technischen Komitee Turnermusik des Deutschen Turner-Bundes.</p>
<div class="stack-10">
${heading(ctx.h + 1, 'sub-title', 'Stipendien und Auszeichnungen')}
<ul class="rule-list rule-list--plain">
<li>Richard-Wagner-Stipendiatin 2024</li>
<li>Stipendium der Wohltätigkeitsanstalt zur Einigkeit, Frankfurt, 2026</li>
<li>Zweite Runde im Unternehmenswettbewerb der Hochschule für Musik Detmold</li>
</ul>
</div>
</div>
</div>
</section>`;

// ---------------------------------------------------------------- Presse

const press = (ctx, { title, source, quote, href, link }) => html`<li>
${heading(ctx.pressLevel, 'press-title', title)}
<span class="press-source">${source}</span>
${quote ? html`<blockquote>${quote}</blockquote>` : ''}
<a class="more-link" href="${href}" rel="noopener external">${link}<span class="vh"> (externe Seite)</span></a>
</li>`;

export const presse = (ctx, level = ctx.h) => {
  const c = { ...ctx, h: level, pressLevel: level + 1 };
  return html`
<section class="band band--tint">
<div class="wrap band-pad stack-40">
${sectionHead(c, { kicker: 'Was sagt die Presse?', title: 'Presse', id: 'presse', lead: 'Berichte über meine Arbeit mit Kindern.' })}
<ul class="rule-list press">
${press(c, { title: 'Kleine Musiker begeistern', source: 'Zeitungsbericht zum Abschlusskonzert der Musikalischen Früherziehung, Musikzug der SKG Schneppenhausen, Juli 2026', quote: '„Mit einer liebevoll erzählten Geschichte führte Baenas durch das Programm“', href: 'https://skg-musikzug.com/2026/07/05/begeisternder-abschluss-der-musikalischen-fruherziehung-vor-vollem-haus/', link: 'Zum Beitrag des Musikzugs' })}
${press(c, { title: '40 Kinder zeigen nach fünf Tagen Musikschule ein einstündiges Konzert', source: 'Frankfurter Neue Presse (fnp.de), 7. Juli 2026', href: 'https://www.fnp.de/lokales/wetteraukreis/bad-nauheim-ort78877/40-kinder-zeigen-nach-fuenf-tagen-musikschule-ein-einstuendiges-konzert-94385430.html', link: 'Zum Artikel' })}
${press(c, { title: 'Die Mäuschen von Wixhausen', source: 'Arheilger Post, 18. April 2024, Seite 7', quote: '„Es war eine tolle Woche für alle.“', href: 'https://www.arheilger-post.de/files/onlinezeitungen/pd24_Arheilgen_HP_20240418_web.pdf', link: 'Zur Ausgabe (PDF)' })}
</ul>
</div>
</section>`;
};

// ---------------------------------------------------------------- Kontakt

export const kontakt = (ctx, level = ctx.h) => html`
<section class="wrap kontakt">
<p class="kicker">Kontakt</p>
${heading(level, 'kontakt-title', 'Konzert, Workshop oder Unterricht? Schreib mir.', 'kontakt')}
<a class="kontakt-mail" href="mailto:${site.email}">${site.email}</a>
<p class="kontakt-more">Instagram: <a href="${site.instagram.url}" rel="noopener external">${site.instagram.handle}</a></p>
</section>`;
