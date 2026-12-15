#!/usr/bin/env python3
"""Placeholder app icons for P0 (the real brand arrives in P6).

A green notebook tile with the letter «د» (daftar) in IBM Plex Sans Arabic Bold.
Run from the repo root: python3 scripts/brand/make-placeholder-icons.py
"""
from PIL import Image, ImageDraw, ImageFont

PAPER = (247, 243, 234, 255)
GREEN = (31, 95, 74, 255)
GOLD = (201, 162, 39, 255)
FONT = 'assets/fonts/ibm-plex-sans-arabic/IBMPlexSansArabic-Bold.ttf'


def mark(size, scale):
    """The notebook tile, `scale` = fraction of the canvas it occupies."""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    w = int(size * scale)
    x0 = (size - w) // 2
    r = w // 6
    d.rounded_rectangle([x0, x0, x0 + w, x0 + w], radius=r, fill=GREEN)
    # spine (on the right: Arabic books open to the left)
    sw = w // 9
    d.rectangle([x0 + w - r - sw, x0, x0 + w - r, x0 + w], fill=GOLD)
    font = ImageFont.truetype(FONT, int(w * 0.62))
    d.text((x0 + (w - sw) * 0.46, size / 2), 'د', font=font, fill=PAPER, anchor='mm')
    return img


def save(img, path):
    img.save(path)
    print('wrote', path)


icon = Image.new('RGBA', (1024, 1024), PAPER)
icon.alpha_composite(mark(1024, 0.78))
save(icon, 'assets/images/icon.png')
save(mark(1024, 0.56), 'assets/images/adaptive-icon.png')  # inside the 66% safe zone
save(mark(512, 0.9), 'assets/images/splash-icon.png')
