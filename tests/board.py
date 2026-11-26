#!/usr/bin/env python3
"""Lay several screenshots out side by side on one big labelled image.

    python3 tests/board.py OUT.png "Title" COLUMN_WIDTH MAX_HEIGHT label=path [label=path ...]

Each screenshot is scaled to COLUMN_WIDTH. A page taller than MAX_HEIGHT
continues in the next column, so a long page reads top to bottom, left to right.
A label starting with "#" starts a new row with that text as the row heading.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "fonts")
INK, MUTED, ACCENT, BG, LINE = "#1E1522", "#5A4E5F", "#B3124C", "#FFFFFF", "#D8CEDB"
GAP, PAD, LABEL = 28, 48, 54


def font(size):
    for path in ("/System/Library/Fonts/Helvetica.ttc", "/System/Library/Fonts/Supplemental/Arial.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def strips(path, width, max_h):
    im = Image.open(path).convert("RGB")
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    return [im.crop((0, y, width, min(y + max_h, h))) for y in range(0, h, max_h)]


def main():
    out, title, width, max_h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    rows, current = [], {"heading": None, "cols": []}
    for arg in sys.argv[5:]:
        if arg.startswith("#"):
            if current["cols"]:
                rows.append(current)
            current = {"heading": arg[1:].strip(), "cols": []}
            continue
        label, path = arg.split("=", 1)
        w = width
        if "@" in label:  # "label@240" overrides the column width
            label, w = label.rsplit("@", 1)
            w = int(w)
        for i, strip in enumerate(strips(path, w, max_h)):
            current["cols"].append((label if i == 0 else label + " (weiter)", strip))
    if current["cols"]:
        rows.append(current)

    title_h = 120
    row_sizes = []
    for row in rows:
        w = sum(s.width for _, s in row["cols"]) + GAP * (len(row["cols"]) - 1)
        h = max(s.height for _, s in row["cols"]) + LABEL + (70 if row["heading"] else 0)
        row_sizes.append((w, h))
    total_w = max(w for w, _ in row_sizes) + 2 * PAD
    total_h = title_h + sum(h for _, h in row_sizes) + GAP * 2 * len(rows) + PAD

    board = Image.new("RGB", (total_w, total_h), BG)
    d = ImageDraw.Draw(board)
    d.text((PAD, 36), title, fill=INK, font=font(52))
    y = title_h
    for row, (_, h) in zip(rows, row_sizes):
        if row["heading"]:
            d.rectangle((PAD, y, PAD + 10, y + 44), fill=ACCENT)
            d.text((PAD + 24, y), row["heading"], fill=INK, font=font(38))
            y += 70
        x = PAD
        for label, strip in row["cols"]:
            d.text((x, y + 10), label, fill=MUTED, font=font(26))
            board.paste(strip, (x, y + LABEL))
            d.rectangle((x - 1, y + LABEL - 1, x + strip.width, y + LABEL + strip.height), outline=LINE)
            x += strip.width + GAP
        y += h - (70 if row["heading"] else 0) + GAP * 2
    board.save(out)
    print(out, board.size)


if __name__ == "__main__":
    main()
