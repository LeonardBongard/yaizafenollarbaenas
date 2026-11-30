#!/usr/bin/env python3
"""Schneidet aus Aufnahmen ein Hörbeispiel für die Website.

    python3 scripts/hoerbeispiel.py NAME TEIL [TEIL ...] [--ein SEK] [--aus SEK]

TEIL ist eine Datei (Ton oder Video; vom Video wird nur der Ton genommen),
wahlweise mit Ausschnitt: DATEI@AB-BIS, Zeiten als Sekunden oder min:sek.
Jeder Teil wird ab BIS über --aus Sekunden ausgeblendet (Standard 1.5), der
erste Teil mit --ein Sekunden eingeblendet (Standard 0). Mehrere Teile werden
hintereinander gehängt (ein Medley). Angaben zur Aufnahme (Gerät, Datum)
kommen nicht in die Datei.

Die beiden Hörbeispiele auf der Seite sind so entstanden:

    python3 scripts/hoerbeispiel.py strengthening-families \\
        "static/input_raw/eins.mpeg@0-8" "static/input_raw/zwei.mp4@0-16.5"
    python3 scripts/hoerbeispiel.py das-muellmonster \\
        "static/input_raw/video.mp4@0:52-1:37" --ein 1.5

Ergebnis: public/audio/NAME.mp3. Danach in content/lieder.json eintragen.
"""
import argparse
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def seconds(text):
    """'97', '97.5' oder '1:37' -> Sekunden."""
    total = 0.0
    for piece in text.split(":"):
        total = total * 60 + float(piece)
    return total


def part(spec):
    """'datei@52-1:37' -> (datei, 52.0, 97.0); ohne Ausschnitt -> (datei, 0.0, None)."""
    path, at, span = spec.rpartition("@")
    if not at or "-" not in span or os.path.exists(spec):
        return spec, 0.0, None
    start, _, end = span.partition("-")
    return path, seconds(start), seconds(end)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("name")
    p.add_argument("teile", nargs="+")
    p.add_argument("--ein", type=float, default=0.0, help="Sekunden Einblenden am Anfang")
    p.add_argument("--aus", type=float, default=1.5, help="Sekunden Ausblenden am Ende jedes Ausschnitts")
    p.add_argument("--nach", default=os.path.join(ROOT, "public", "audio"), help="Zielordner")
    a = p.parse_args()

    same = "aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo"
    inputs, chains = [], []
    for i, spec in enumerate(a.teile):
        path, start, end = part(spec)
        if not os.path.exists(path):
            sys.exit(f"Datei fehlt: {path}")
        inputs += ["-i", path]
        steps = []
        if end is not None:
            if end <= start:
                sys.exit(f"Ausschnitt endet vor dem Anfang: {spec}")
            steps += [f"atrim={start}:{end + a.aus}", "asetpts=PTS-STARTPTS"]
            if i == 0 and a.ein > 0:
                steps.append(f"afade=t=in:st=0:d={a.ein}")
            steps.append(f"afade=t=out:st={end - start}:d={a.aus}")
        elif i == 0 and a.ein > 0:
            steps.append(f"afade=t=in:st=0:d={a.ein}")
        steps.append(same)
        chains.append(f"[{i}:a:0]{','.join(steps)}[p{i}]")
    joined = "".join(f"[p{i}]" for i in range(len(a.teile)))
    graph = ";".join(chains) + f";{joined}concat=n={len(a.teile)}:v=0:a=1[out]"

    out = os.path.join(a.nach, f"{a.name}.mp3")
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *inputs, "-filter_complex", graph,
         "-map", "[out]", "-map_metadata", "-1", "-map_chapters", "-1",
         "-codec:a", "libmp3lame", "-b:a", "160k", "-write_xing", "1", out],
        check=True,
    )
    length = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
        check=True, capture_output=True, text=True,
    ).stdout.strip()
    print(f"{os.path.relpath(out, ROOT)}: {float(length):.1f} Sekunden, {os.path.getsize(out)} Bytes")


if __name__ == "__main__":
    main()
