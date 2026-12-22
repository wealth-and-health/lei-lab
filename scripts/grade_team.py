"""Colour-grade the lab group photos for the website: a gentle warm, filmic look that sits with the black-gold page.

    python scripts/grade_team.py      # img/team/src-*.jpg  ->  img/team/<name>.webp (+ -m.webp for phones)
"""
import glob, os
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

def grade(im):
    im = im.convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255
    # soft filmic curve: lifted blacks, gently rolled-off highlights
    a = .03 + .94 * (a - .5 * np.sin(2 * np.pi * a) * .045)
    # warm the highlights, cool the shadows a touch (split-tone)
    lum = (a @ np.array([.299, .587, .114]))[..., None]
    a += (lum - .5) * np.array([.035, .012, -.04])
    a = np.clip(a, 0, 1)
    out = Image.fromarray((a * 255).astype(np.uint8))
    out = ImageEnhance.Color(out).enhance(.9)          # calm the very saturated maples a little
    out = ImageEnhance.Contrast(out).enhance(1.04)
    # subtle vignette
    w, h = out.size
    y, x = np.ogrid[:h, :w]
    r = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    v = np.clip(1 - .16 * np.clip(r - .55, 0, None) ** 1.6, 0, 1)[..., None]
    b = np.asarray(out).astype(np.float32) * v
    return Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1, percent=40, threshold=3))

for f in sorted(glob.glob("img/team/src-*.jpg")):
    name = os.path.basename(f)[4:-4]
    g = grade(Image.open(f))
    for suf, wid, q in (("", 1600, 80), ("-m", 900, 76)):
        im = g.resize((wid, round(g.height * wid / g.width)), Image.LANCZOS)
        im.save(f"img/team/{name}{suf}.webp", quality=q, method=6)
    print(name, g.size)
