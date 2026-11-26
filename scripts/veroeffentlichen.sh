#!/bin/bash
# Veröffentlicht die gebaute Seite (dist/) im öffentlichen Repository.
#
# Der Quellcode, die Originalfotos und alle Notizen bleiben im privaten
# Repository. Öffentlich wird nur, was ein Browser ohnehin sieht: HTML, Bilder
# in Web-Größe, Schriften, Töne, Kalender. Es gibt dort immer nur einen einzigen
# Stand (kein Verlauf), jede Veröffentlichung ersetzt den vorigen.
#
#   node build.mjs && bash scripts/veroeffentlichen.sh
#   ZIEL=/pfad/oder/adresse bash scripts/veroeffentlichen.sh    (anderes Ziel)
set -euo pipefail
cd "$(dirname "$0")/.."
ZIEL="${ZIEL:-git@github.com:LeonardBongard/yaizafenollarbaenas.git}"

if [ ! -f dist/index.html ]; then
  echo "dist/ fehlt. Erst: node build.mjs" >&2
  exit 1
fi

# Sicherung: In dist/ darf nichts liegen, was kein Browser braucht.
FREMD="$(find dist -type f ! \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.jpg' -o -name '*.avif' -o -name '*.png' -o -name '*.svg' -o -name '*.ico' -o -name '*.woff2' -o -name '*.mp3' -o -name '*.ics' -o -name '*.xml' -o -name 'robots.txt' -o -name 'LICENSE-*.txt' -o -name 'termine.json' -o -name 'site.webmanifest' -o -name '.nojekyll' \))"
if [ -n "$FREMD" ]; then
  echo "Abbruch: unerwartete Dateien in dist/:" >&2
  echo "$FREMD" >&2
  exit 1
fi

STAND="$(mktemp -d)"
cp -R dist/. "$STAND/"
cd "$STAND"
git init -q -b main
git config user.name "website-bot"
git config user.email "website-bot@users.noreply.github.com"
git add -A
git commit -q -m "Website, Stand $(date -u '+%Y-%m-%d %H:%M') UTC"
git push -q -f "$ZIEL" main
echo "Veröffentlicht: $(git ls-files | wc -l | tr -d ' ') Dateien nach $ZIEL"
