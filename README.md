# yaizafenollarbaenas

Website von Yaiza Fenollar Baenas: Musikvermittlerin, Musikpädagogin, Flötistin.

Version 2 ersetzt die alte Vorlagen-Seite. Sie ist eine statische Seite aus
HTML, CSS und 4 kB JavaScript, ohne Framework und ohne Abhängigkeiten zur
Laufzeit. Was der Browser lädt, kommt ausschließlich von der Seite selbst.

## Ansehen

```bash
npm run dev
```

Baut die Seite nach `dist/` und zeigt sie unter http://localhost:4173/. Bei
Änderungen in `src/` oder `public/` wird neu gebaut.

Solange die Struktur nicht entschieden ist, gibt es zwei Fassungen aus
denselben Bausteinen:

- `/` — mehrere Seiten (Start, Musikvermittlung, Unterricht, Flöte, Projekte, Lieder, Über mich)
- `/einseiter/` — eine lange Seite wie in Yaizas Entwurf (für Suchmaschinen gesperrt)

## Inhalte ändern

| Was | Wo |
| --- | --- |
| Termine | `src/data/termine.mjs`. Vergangene Termine verschwinden von selbst. |
| Texte und Bilder der Bereiche | `src/sections.mjs` |
| Name, E-Mail, Instagram, Bildnachweise, Adresse der Seite | `src/data/site.mjs` |
| Impressum, Datenschutz, Seitentitel | `src/pages.mjs` |
| Neues Foto | Datei nach `assets-src/photos/` legen, dann `npm run images` |
| Hörbeispiel | mp3 nach `public/audio/` legen und in `src/sections.mjs` bei `songs` eintragen |

`npm run images` braucht Python mit Pillow und `avifenc`. Es erzeugt AVIF und
JPEG in mehreren Größen und entfernt alle Metadaten (Aufnahmeort, Kamera). Die
erzeugten Dateien in `public/img/` werden mit eingecheckt, damit der Bau der
Seite nur Node braucht.

## Prüfen

```bash
npm test
```

| Prüfung | Was sie sicherstellt |
| --- | --- |
| `tests/check-content.mjs` | Jeder Text, jede Bildbeschreibung und jeder Link aus Yaizas Entwurf steht auf der Seite. |
| `tests/check-static.mjs` | Nichts lädt von fremden Servern, die Content Security Policy hält, alle Links und Bilder existieren, Überschriften und Alt-Texte stimmen, Titel und Beschreibungen sind eindeutig. |
| `tests/check-browser.mjs` | In einem echten Browser bei 375, 768 und 1360 px: Barrierefreiheit (axe, WCAG 2.2 AA), kein Querscrollen, Tastaturbedienung, Menü, Bild-Großansicht, Termine. Macht Screenshots nach `tests/.out/shots/`. |
| `tests/lighthouse.sh` | Lighthouse-Werte für vier Seiten (braucht `CHROME_PATH`). |

`npm run check:browser` nutzt das Chromium, das Playwright 1.60 lokal ablegt
(`npx playwright@1.60.0 install chromium`).

## Aufbau

```
build.mjs            baut dist/ (Node, keine Abhängigkeiten)
src/data/            Termine, Stammdaten, Bild-Manifest
src/sections.mjs     die Inhaltsbereiche, für beide Fassungen
src/pages.mjs        Seiten, Impressum, Datenschutz, strukturierte Daten
src/layout.mjs       Seitenrahmen: <head>, Navigation, Fußzeile, CSP
src/styles/main.css  Gestaltung
src/js/site.js       Menü, Bild-Großansicht, Termine ausblenden
public/              wird unverändert übernommen: Bilder, Schriften, Favicon
assets-src/photos/   Ausgangsfotos
scripts/             Bild-Aufbereitung, lokaler Server
tests/               Prüfungen
docs/                Anforderungen und offene Entscheidungen
```

## Veröffentlichung

Noch nicht eingerichtet. GitHub Pages liefert zurzeit den Stand von `main`
aus, also die alte Seite. Vor dem Umstellen: Adresse der Seite in
`src/data/site.mjs` eintragen, Impressum und Datenschutz ausfüllen, die nicht
gewählte Fassung entfernen.

Schriften: Bricolage Grotesque und Figtree, beide SIL Open Font License
(`public/fonts/`).
