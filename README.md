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

Die Einseiter-Fassung aus Yaizas Entwurf liegt im Tag `v2-basis`.

## Inhalte ändern

| Was | Wo |
| --- | --- |
| Termine | `content/termine.json`, am besten über `node scripts/termine.mjs` (hinzufügen, verlegen, absagen). Regeln in `AGENTS.md`. |
| Texte und Bilder der Bereiche | `src/sections.mjs` |
| Name, E-Mail, Instagram, Bildnachweise, Adresse der Seite | `src/data/site.mjs` |
| Impressum, Datenschutz, Seitentitel | `src/pages.mjs` |
| Neues Foto | Datei nach `assets-src/photos/` legen, dann `npm run images` |
| Hörbeispiel | mp3 nach `public/audio/` legen und in `content/lieder.json` eintragen |
| Besucherzählung, Kontaktformular | Adressen der Dienste in `src/data/site.mjs` (`analytics`, `contact`). Leer = aus bzw. Mailprogramm. |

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
| `tests/check-functions.mjs` | Die Funktionen, benutzt wie von einer Besucherin: Hörbeispiel abspielen, Formular senden, Adresse kopieren, Zählung, Kalenderdateien, Termin-Werkzeug. |
| `tests/lighthouse.sh` | Lighthouse-Werte für vier Seiten (braucht `CHROME_PATH`). |
| `tests/check-launch.mjs` | Die Startfreigabe: keine Platzhalter, keine Entwürfe, keine Vergleichsfassung, Bildrechte bestätigt. Schlägt fehl, bis alles erledigt ist. |

Die Liste, was vor dem Start noch zu tun ist, steht in `docs/launch-audit/` (`spec.mjs` ist die Quelle, `LISTE.md` die Tabelle). `node tests/audit-shots.mjs before|after` macht die Vorher- und Nachher-Fotos, `node tests/audit-report.mjs` baut daraus die bebilderte Liste.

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

Zwei Repositories, damit nur öffentlich ist, was ein Browser ohnehin sieht:

- **Dieses Repository ist privat:** Quellcode, Originalfotos, Notizen, Tests.
- **Das öffentliche Repository** enthält nur die gebaute Seite (`dist/`) als
  einen einzigen Stand ohne Verlauf. GitHub Pages liefert sie aus.

`bash scripts/veroeffentlichen.sh` schiebt `dist/` hinüber und bricht ab, wenn
dort etwas liegt, das kein Browser braucht. Zwei Workflows in
`.github/workflows/` rufen es auf:

- `veroeffentlichen.yml` baut, prüft und veröffentlicht bei jedem Push auf
  `main`, jede Nacht und auf Knopfdruck. Braucht das Secret `DEPLOY_KEY`.
- `termin.yml` ändert einen Termin (Formular bei GitHub oder
  `gh workflow run termin.yml -f befehl=move -f id=… -f datum=…`), prüft und
  veröffentlicht.

Optional unter Settings → Variables: `ANALYTICS_ENDPOINT` (Besucherzählung,
z. B. `https://NAME.goatcounter.com/count`) und `FORM_ENDPOINT`
(Formulardienst). Ohne Formulardienst übergibt das Kontaktformular die fertige
Nachricht an das Postfach der Besucherin.

Von Hand, ohne GitHub Actions: `npm test && node build.mjs && bash scripts/veroeffentlichen.sh`.

Fassungen: Tag `v2-basis` ist Yaizas Entwurf als Website (Rückfall), Tag
`v2-praxis` die Fassung mit den Funktionen. Entwürfe für später:
`DRAFTS=1 node build.mjs`, Bilder dazu in `docs/zukunft/`.

Schriften: Bricolage Grotesque und Figtree, beide SIL Open Font License
(`public/fonts/`).
