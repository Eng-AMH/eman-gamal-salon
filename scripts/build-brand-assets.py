"""Rebuilds favicon / app icons / OG image from the supplied logo (brand/Asset_1.png).
Run from the project root:  python3 scripts/build-brand-assets.py   (needs: pip install pillow numpy)
Brand colours come from the logo itself: brown #673D25 (103,61,37) on a warm cream tile #F3E6D3.
Writes into public/: favicon.ico, favicon-16.png, favicon-32.png, apple-touch-icon.png,
icon-192.png, icon-512.png, icon-512-maskable.png, og-image.png (1200x630).
The in-page logos (public/img/logo*.webp, wordmark.webp) are exact crops/recolours of the same file."""
from PIL import Image, ImageDraw
import os, struct, io, numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'brand', 'Asset_1.png')
OUT = os.path.join(ROOT, 'public')
BROWN = (103, 61, 37)
CREAM = (243, 230, 211)          # #F3E6D3 (same cream the cashier manifest already uses)

src = Image.open(SRC).convert('RGBA')
# monogram = top band of the logo (rows 0-510, x 148-722), full lockup = whole file
MONO = src.crop((148, 0, 723, 511))
FULL = src

def paste_centered(canvas, img, width=None, height=None, dy=0):
    w, h = img.size
    if width: s = width / w
    else: s = height / h
    nw, nh = round(w * s), round(h * s)
    im = img.resize((nw, nh), Image.LANCZOS)
    canvas.alpha_composite(im, ((canvas.width - nw) // 2, (canvas.height - nh) // 2 + dy))

def tile(size, mono_frac, radius_frac, full_bleed=False, ss=4):
    S = size * ss
    c = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    if full_bleed:
        d.rectangle((0, 0, S, S), fill=CREAM + (255,))
    else:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=round(S * radius_frac), fill=CREAM + (255,))
    paste_centered(c, MONO, width=round(S * mono_frac))
    return c.resize((size, size), Image.LANCZOS)

def save_png(im, name):
    im.save(f'{OUT}/{name}', optimize=True)
    print(name, im.size, im.mode)

# --- app / touch icons
save_png(tile(512, 0.78, 0.2), 'icon-512.png')                       # any, rounded tile
save_png(tile(192, 0.78, 0.2), 'icon-192.png')
save_png(tile(512, 0.56, 0, full_bleed=True).convert('RGB'), 'icon-512-maskable.png')   # safe zone: monogram inside the central 80% circle
save_png(tile(180, 0.70, 0, full_bleed=True).convert('RGB'), 'apple-touch-icon.png')    # iOS adds its own rounded mask

# --- favicons (rounded tile, monogram fills ~86% so it stays legible at 16px)
fav = {n: tile(n, 0.86, 0.2, ss=16 if n < 64 else 8) for n in (16, 32, 48)}
for n in (16, 32):
    save_png(fav[n], f'favicon-{n}.png')

# .ico with PNG-compressed 16/32/48 entries
def ico(images):
    blobs = []
    for im in images:
        b = io.BytesIO(); im.save(b, 'PNG', optimize=True); blobs.append((im.width, im.height, b.getvalue()))
    head = struct.pack('<HHH', 0, 1, len(blobs))
    off = 6 + 16 * len(blobs); ents = b''; data = b''
    for w, h, blob in blobs:
        ents += struct.pack('<BBBBHHII', w % 256, h % 256, 0, 0, 1, 32, len(blob), off + len(data))
        data += blob
    return head + ents + data
open(f'{OUT}/favicon.ico', 'wb').write(ico([fav[16], fav[32], fav[48]]))
print('favicon.ico', len(open(f'{OUT}/favicon.ico', 'rb').read()), 'bytes')

# --- Open Graph / Twitter card 1200x630: the real stacked logo, centred, on cream
W, H = 1200, 630
yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .75)) ** 2)
t = np.clip(r, 0, 1)[..., None]
inner = np.array([250, 242, 230], float); outer = np.array(CREAM, float)
bg = (inner * (1 - t) + outer * t).astype(np.uint8)
og = Image.fromarray(bg, 'RGB').convert('RGBA')
d = ImageDraw.Draw(og)
d.rectangle((26, 26, W - 27, H - 27), outline=BROWN + (90,), width=2)      # thin brand frame
paste_centered(og, FULL, height=510)
og = og.convert('RGB')
og.save(f'{OUT}/og-image.png', optimize=True)
print('og-image.png', og.size, os.path.getsize(f'{OUT}/og-image.png'), 'bytes')
