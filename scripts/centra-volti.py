#!/usr/bin/env python3
"""Centra i volti nelle luci: ritaglia ogni foto in un quadrato con il viso al centro.

    python3 scripts/centra-volti.py            # tutte le foto di volti-originali/da-centrare/
    python3 scripts/centra-volti.py giulia     # solo alcune

Legge volti-originali/da-centrare/<nome>.png (le foto così come sono arrivate, già col nome giusto) e scrive
frontend/public/volti/<nome>.png: quadrato 320 × 320 con il centro del viso al centro, così nel cerchio della
lampadina si vede la faccia intera. Serve Pillow (python3 -c "import PIL").

VISI: dove sta il viso in ogni foto, in frazioni della foto (0 = sinistra/alto, 1 = destra/basso):
  cx, cy = centro del viso (circa il naso, a metà tra attaccatura dei capelli e mento)
  lato   = lato del quadrato in frazioni dell'altezza (None = il più grande possibile)
Una foto non in tabella è centrata (0.5, 0.5). Dopo: docker compose up -d --build frontend
"""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'volti-originali' / 'da-centrare'
DST = ROOT / 'frontend' / 'public' / 'volti'
SIZE = 320

VISI = {
    'albert':       (0.50, 0.57, None),
    'alessandro-d': (0.50, 0.52, None),
    'alessandro-g': (0.45, 0.42, None),
    'alessandro-r': (0.50, 0.53, None),
    'andrea':       (0.50, 0.48, None),
    'antonio':      (0.50, 0.50, None),
    'claudia':      (0.50, 0.61, None),
    'daniele-b':    (0.50, 0.51, None),
    'daniele-c':    (0.50, 0.47, None),
    'davide':       (0.50, 0.48, None),
    'emanuela':     (0.48, 0.50, None),
    'francesca-b':  (0.50, 0.50, None),
    'francesca-s':  (0.55, 0.55, None),
    'giulia':       (0.52, 0.52, None),
    'giuseppe-b':   (0.47, 0.58, 0.72),
    'harold':       (0.40, 0.55, 0.78),
    'irene':        (0.45, 0.52, None),
    'jessica':      (0.50, 0.60, None),
    'lorenzo':      (0.50, 0.54, None),
    'loris':        (0.50, 0.55, None),
    'macwell':      (0.50, 0.50, None),
    'maria':        (0.55, 0.45, 0.85),
    'martina-a':    (0.45, 0.47, None),
    'martina-c':    (0.50, 0.50, None),
    'maurizio':     (0.50, 0.52, None),
    'paolo':        (0.52, 0.50, None),
    'roberta':      (0.50, 0.50, None),
    'saverio':      (0.50, 0.50, None),
    'silvia':       (0.50, 0.58, 0.65),
    'victor':       (0.50, 0.50, 0.80),
}


def centra(src: Path, dst: Path) -> None:
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    cx, cy, lato = VISI.get(src.stem, (0.5, 0.5, None))
    side = min(w, h) if lato is None else min(w, h, round(lato * h))
    # quadrato centrato sul viso, spostato quanto basta per restare dentro la foto
    left = min(max(round(cx * w - side / 2), 0), w - side)
    top = min(max(round(cy * h - side / 2), 0), h - side)
    im.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS).save(dst, optimize=True)
    print(f'{src.stem}: {w}×{h} → quadrato {side} px da ({left}, {top})')


nomi = sys.argv[1:] or sorted(p.stem for p in SRC.glob('*.png'))
for n in nomi:
    centra(SRC / f'{n}.png', DST / f'{n}.png')
