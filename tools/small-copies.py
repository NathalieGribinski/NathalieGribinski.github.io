"""Remakes the light copies (assets/img/sm/) of every picture that is new or has changed.
Needs Pillow. Run from the project folder:  python3 tools/small-copies.py
Main pictures: shortest side 600px (grids). Extra pictures (name--2 ...): 240px (little thumbnails).
assets/data/small-copies.json remembers which version of each picture its light copy was made from;
build.sh warns when one is out of date."""
import glob, hashlib, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

NOTE = 'src/assets/data/small-copies.json'
seen = json.load(open(NOTE)) if os.path.exists(NOTE) else {}
redo = set(sys.argv[1:])   # optional: pictures to remake whatever the note says

def one(p):
    h = hashlib.md5(open(p, 'rb').read()).hexdigest()
    o = p.replace('/assets/img/', '/assets/img/sm/')
    if seen.get(p[4:]) == h and os.path.exists(o) and p not in redo: return p, h, False
    i = Image.open(p); i = i.convert('RGBA' if 'A' in i.mode else 'RGB')
    k = (240 if re.search(r'--\d+\.webp$', p) else 600) / min(i.size)
    if k < 1: i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)
    os.makedirs(os.path.dirname(o), exist_ok=True)
    i.save(o, 'WEBP', quality=80, method=6)
    return p, h, True

files = [p for d in ('commissions', 'corporate', 'digital', 'paintings') for p in glob.glob(f'src/assets/img/{d}/**/*.webp', recursive=True)]
with ThreadPoolExecutor(6) as e: done = list(e.map(one, files))
json.dump({p[4:]: h for p, h, _ in sorted(done)}, open(NOTE, 'w'), indent=0)
print('light copies:', len(done), 'remade:', sum(d[2] for d in done))
