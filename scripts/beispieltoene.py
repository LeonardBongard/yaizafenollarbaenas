#!/usr/bin/env python3
"""Erzeugt drei kurze Beispieltöne als Platzhalter für die Hörbeispiele.

Synthetische Melodien, keine Aufnahmen: Sie zeigen nur, dass der Player
funktioniert. Sobald echte Aufnahmen da sind, in content/lieder.json die
Datei eintragen und "platzhalter" entfernen.

    python3 scripts/beispieltoene.py     (braucht ffmpeg)
"""
import math
import os
import struct
import subprocess
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
RATE = 44100
NOTE = {"c": 261.63, "d": 293.66, "e": 329.63, "f": 349.23, "g": 392.0, "a": 440.0, "h": 493.88, "C": 523.25, "D": 587.33, "E": 659.25, "-": 0}
# (Noten, Viertel pro Minute): drei kleine Melodien in C-Dur
TUNES = {
    "beispielton-1": ("c e g e c e g - a g f e d - c -", 132),
    "beispielton-2": ("g g a g C h - g g a g D C -", 108),
    "beispielton-3": ("e d c d e e e - d d d - e g g - e d c d e e e e d d e d c - - -", 168),
}


def tone(freq, seconds):
    n = int(RATE * seconds)
    out = []
    for i in range(n):
        t = i / RATE
        if not freq:
            out.append(0.0)
            continue
        # soft, flute-like: fundamental plus two quiet overtones and a little vibrato
        vib = 1 + 0.004 * math.sin(2 * math.pi * 5 * t)
        v = math.sin(2 * math.pi * freq * vib * t) + 0.25 * math.sin(4 * math.pi * freq * t) + 0.08 * math.sin(6 * math.pi * freq * t)
        env = min(1, i / (0.04 * RATE)) * min(1, (n - i) / (0.08 * RATE))
        out.append(0.32 * v * env)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, (notes, bpm) in TUNES.items():
        samples = []
        for n in notes.split():
            samples += tone(NOTE[n], 60 / bpm)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            path = tmp.name
        with wave.open(path, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32767)) for s in samples))
        target = os.path.join(OUT, name + ".mp3")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-codec:a", "libmp3lame", "-b:a", "96k",
                        "-map_metadata", "-1", target], check=True)
        os.unlink(path)
        print(name, "%.1f s" % (len(samples) / RATE), os.path.getsize(target), "bytes")


if __name__ == "__main__":
    main()
