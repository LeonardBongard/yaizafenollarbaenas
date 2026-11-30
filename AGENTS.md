# Für Agenten und alle, die die Seite pflegen

Website von Yaiza Fenollar Baenas. Statische Seite, gebaut mit `node build.mjs`
nach `dist/`. Inhalte, die sich ändern, liegen als Daten in `content/`.

## Termine ändern

Quelle ist `content/termine.json`. Nicht von Hand bearbeiten, sondern das
Werkzeug benutzen: Es prüft jede Änderung und speichert nur gültige Daten.

```bash
node scripts/termine.mjs list
node scripts/termine.mjs add --date 2027-05-09 --time "16 Uhr" --title "Das Müllmonster-Konzert" --sub "Kinderkonzert im Ensemble" --place "Alte Oper Frankfurt" --address "Opernplatz 1, 60313 Frankfurt" --link https://example.org/tickets --link-label "Tickets"
node scripts/termine.mjs move ID --date 2027-05-16 --time "17 Uhr"
node scripts/termine.mjs cancel ID --note "Fällt wegen Krankheit aus"
node scripts/termine.mjs set ID --place "Neuer Saal" --address "-"
node scripts/termine.mjs remove ID
```

Regeln:

- Ein Termin wird **verlegt**, nicht gelöscht und neu angelegt: `move` merkt sich
  das alte Datum, die Seite zeigt „Verlegt vom …“, und Kalender-Abonnenten
  bekommen die Änderung, weil die `id` gleich bleibt. Die `id` nie ändern.
- Ein Termin wird **abgesagt**, nicht gelöscht: `cancel`. Er bleibt bis zu seinem
  Datum durchgestrichen sichtbar. `remove` nur für Irrtümer.
- Vergangene Termine bleiben in der Datei. Sie erscheinen unter „Bisher“ auf
  der Termine-Seite.
- Texte übernimmt man wörtlich von Yaiza oder vom Veranstalter. Nichts
  dazuerfinden: kein Preis, keine Adresse, kein Link, der nicht belegt ist.
- Deutsche Anführungszeichen „so“, Uhrzeit als `11 Uhr` oder `19.30 Uhr`,
  Datum als `JJJJ-MM-TT`.

Felder: `id`, `dates` (ein oder mehrere Tage), `time`, `title`, `sub`, `place`,
`address`, `link` (`href`, `label`), `status` (`geplant`, `verlegt`,
`abgesagt`, `ausverkauft`), `note`, `previousDates`.

## Hörbeispiele

`content/lieder.json`. Aufnahme (Ton oder Video) mit
`python3 scripts/hoerbeispiel.py NAME "DATEI@AB-BIS"` zuschneiden: Ausschnitt,
am Ende ausgeblendet, auf Wunsch eingeblendet, mehrere Teile als Medley (siehe
Kopf des Skripts). Das Ergebnis landet in `public/audio/`; bei `file`
eintragen und `"platzhalter": true` entfernen. Die `beispielton-*.mp3` sind
synthetische Platzhalter. „Das Müllmonster“ und das Medley aus „Strengthening
Families“ sind echte Aufnahmen.

## Nach jeder Änderung

```bash
npm test
```

baut die Seite und prüft Inhalt, Links, Barrierefreiheit und die Funktionen
(Player, Formular, Zählung, Kalenderdateien, Termin-Werkzeug). Nur
veröffentlichen, wenn alles grün ist. `node tests/check-launch.mjs` sagt, was
vor dem ersten Start noch fehlt.

## Was man nicht anfasst

- Yaizas Texte in `src/sections.mjs` nur auf ihren Wunsch ändern.
  `tests/check-content.mjs` vergleicht sie mit ihrem Entwurf.
- Keine Skripte, Schriften oder Bilder von fremden Servern einbinden. Die
  Seite lädt alles von sich selbst; `tests/check-static.mjs` prüft das.
- Der Tag `v2-basis` ist die Rückfallfassung und bleibt unverändert.
