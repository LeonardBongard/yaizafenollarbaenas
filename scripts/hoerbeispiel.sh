#!/bin/bash
# Schneidet aus einer Aufnahme ein Hörbeispiel für die Website: die ersten
# Sekunden, dann leise ausgeblendet. Ohne Angaben zur Aufnahme in der Datei.
# Mit DANACH wird eine zweite Aufnahme angehängt (ein Medley): ganz, oder mit
# DANACH_SEKUNDEN ebenfalls gekürzt und ausgeblendet. Die Sekunden der zweiten
# Aufnahme zählen ab dem ersten Ton; ihre Stille am Anfang bleibt als Pause.
#
#   bash scripts/hoerbeispiel.sh AUFNAHME NAME [SEKUNDEN] [AUSBLENDEN] [DANACH] [DANACH_SEKUNDEN]
#   bash scripts/hoerbeispiel.sh "static/input_raw/eins.mp3" strengthening-families 8 1.5 "static/input_raw/zwei.mp4" 15
#
# Ergebnis: public/audio/NAME.mp3. Danach in content/lieder.json eintragen.
set -eu
cd "$(dirname "$0")/.."
IN=$1
NAME=$2
SECONDS_FULL=${3:-8}
FADE=${4:-1.5}
THEN=${5:-}
THEN_SECONDS=${6:-}
OUT="public/audio/$NAME.mp3"
TOTAL=$(echo "$SECONDS_FULL + $FADE" | bc)
SAME="aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo"
CUT="[0:a:0]atrim=0:$TOTAL,asetpts=PTS-STARTPTS,afade=t=out:st=$SECONDS_FULL:d=$FADE,$SAME"
if [ -n "$THEN" ]; then
  SECOND="[1:a:0]$SAME"
  if [ -n "$THEN_SECONDS" ]; then
    # Stille am Anfang der zweiten Aufnahme (0, wenn sie sofort beginnt).
    LEAD=$(ffmpeg -hide_banner -nostats -i "$THEN" -af silencedetect=n=-45dB:d=0.3 -f null - 2>&1 \
      | grep -oE "silence_(start|end): [0-9.]+" | head -2 | tr '\n' ' ' \
      | awk '$1 == "silence_start:" && $2 + 0 < 0.05 && $3 == "silence_end:" { print $4; found = 1 } END { if (!found) print 0 }')
    FROM=$(echo "$LEAD + $THEN_SECONDS" | bc)
    END=$(echo "$FROM + $FADE" | bc)
    SECOND="[1:a:0]atrim=0:$END,asetpts=PTS-STARTPTS,afade=t=out:st=$FROM:d=$FADE,$SAME"
    echo "Zweite Aufnahme: ${LEAD} s Stille am Anfang, Musik bis ${FROM} s, ausgeblendet bis ${END} s"
  fi
  ffmpeg -hide_banner -loglevel error -y -i "$IN" -i "$THEN" \
    -filter_complex "$CUT[a];$SECOND[b];[a][b]concat=n=2:v=0:a=1[out]" \
    -map "[out]" -map_metadata -1 -codec:a libmp3lame -b:a 160k -write_xing 1 "$OUT"
else
  ffmpeg -hide_banner -loglevel error -y -i "$IN" \
    -filter_complex "$CUT[out]" \
    -map "[out]" -map_metadata -1 -codec:a libmp3lame -b:a 160k -write_xing 1 "$OUT"
fi
echo "$OUT: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") Sekunden, $(wc -c < "$OUT" | tr -d ' ') Bytes"
