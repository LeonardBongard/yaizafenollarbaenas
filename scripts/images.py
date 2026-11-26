#!/usr/bin/env python3
"""Turn the photos in assets-src/photos into web images.

For every photo this writes AVIF and JPEG files in several widths to
public/img/ and records them in src/data/images.json. All metadata (EXIF,
GPS position, camera serial numbers) is removed on the way.

Run it after adding or replacing a photo:

    python3 scripts/images.py

Needs Pillow (pip install pillow) and avifenc (brew install libavif).
The generated files are committed, so building the site needs neither.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "photos")
OUT = os.path.join(ROOT, "public", "img")
MANIFEST = os.path.join(ROOT, "src", "data", "images.json")
WIDTHS = [480, 800, 1200, 1600]
JPEG_QUALITY = 78
AVIF_QUALITY = 55  # avifenc -q, 0..100


def widths_for(width):
    """Target widths that do not upscale; always includes the original width."""
    out = [w for w in WIDTHS if w < width]
    out.append(min(width, WIDTHS[-1]))
    return out


def icons():
    """Home-screen and fallback icons: the Y of favicon.svg on the accent colour."""
    from PIL import ImageDraw

    public = os.path.join(ROOT, "public")
    for name, size in (("apple-touch-icon.png", 180), ("icon-192.png", 192), ("icon-512.png", 512), ("favicon-32.png", 32)):
        scale = 8
        im = Image.new("RGB", (64 * scale, 64 * scale), "#B3124C")
        d = ImageDraw.Draw(im)
        w = 7 * scale
        for a, b in (((18, 14), (32, 34)), ((46, 14), (32, 34)), ((32, 34), (32, 52))):
            d.line([(a[0] * scale, a[1] * scale), (b[0] * scale, b[1] * scale)], fill="white", width=w)
        d.rectangle([(32 * scale - w // 2, 33 * scale), (32 * scale + w // 2, 35 * scale)], fill="white")
        small = im.resize((size, size), Image.LANCZOS)
        small.save(os.path.join(public, name), optimize=True)
        if size == 32:  # browsers that ask for /favicon.ico whatever the page says
            small.save(os.path.join(public, "favicon.ico"), format="ICO", sizes=[(32, 32)])


def main():
    avifenc = shutil.which("avifenc")
    if not avifenc:
        sys.exit("avifenc not found (brew install libavif)")
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    for name in sorted(os.listdir(SRC)):
        slug, ext = os.path.splitext(name)
        if ext.lower() not in (".jpg", ".jpeg", ".png") or name.startswith("."):
            continue
        src = os.path.join(SRC, name)
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        entry = {"width": im.width, "height": im.height, "widths": widths_for(im.width)}
        for w in entry["widths"]:
            h = round(im.height * w / im.width)
            jpg = os.path.join(OUT, "%s-%d.jpg" % (slug, w))
            avif = os.path.join(OUT, "%s-%d.avif" % (slug, w))
            fresh = all(
                os.path.exists(p) and os.path.getmtime(p) >= os.path.getmtime(src)
                for p in (jpg, avif)
            )
            if fresh:
                continue
            small = im if w == im.width else im.resize((w, h), Image.LANCZOS)
            # Saving a fresh RGB image writes no EXIF block.
            small.save(jpg, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
                small.save(tmp.name, "PNG")
            try:
                subprocess.run(
                    [avifenc, "-q", str(AVIF_QUALITY), "-s", "6", "--ignore-exif",
                     "--ignore-xmp", tmp.name, avif],
                    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
                )
            finally:
                os.unlink(tmp.name)
        manifest[slug] = entry

    # Social preview image (1200x630) from the hero photo.
    hero = ImageOps.exif_transpose(
        Image.open(os.path.join(SRC, "hero-floete-mikrofon.jpg"))).convert("RGB")
    og = ImageOps.fit(hero, (1200, 630), Image.LANCZOS, centering=(0.62, 0.35))
    og.save(os.path.join(OUT, "og.jpg"), "JPEG", quality=82, optimize=True, progressive=True)

    icons()

    # Every generated JPEG must be free of metadata.
    for f in os.listdir(OUT):
        if f.endswith(".jpg") and len(Image.open(os.path.join(OUT, f)).getexif()):
            sys.exit("EXIF data left in " + f)

    with open(MANIFEST, "w") as fh:
        json.dump(manifest, fh, indent=1, sort_keys=True)
        fh.write("\n")
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print("%d photos, %d files, %.1f MB in public/img" % (
        len(manifest), len(os.listdir(OUT)), total / 1e6))


if __name__ == "__main__":
    main()
