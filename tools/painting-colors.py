"""Finds the main color of every painting on the series pages and writes
src/assets/data/painting-colors.json (used by build.sh for the Browse by Color page).
Run again after adding paintings:  python3 tools/painting-colors.py   (needs Pillow + numpy)"""
import re, glob, json, os
import numpy as np
from PIL import Image

FAMILIES = [("red", 345, 15), ("orange", 15, 40), ("yellow", 40, 70), ("green", 70, 170),
            ("blue", 170, 255), ("purple", 255, 290), ("pink", 290, 345)]

def family(path):
    im = Image.open(path).convert("RGB")
    im.thumbnail((80, 80))
    hsv = np.asarray(im.convert("HSV"), dtype=float) / 255.0
    h, s, v = hsv[..., 0].ravel() * 360, hsv[..., 1].ravel(), hsv[..., 2].ravel()
    colored = (s > 0.3) & (v > 0.25)
    if colored.mean() < 0.08:
        return "black-white"
    w = (s * v)[colored]; hh = h[colored]
    scores = {}
    for name, lo, hi in FAMILIES:
        m = ((hh >= lo) | (hh < hi)) if lo > hi else ((hh >= lo) & (hh < hi))
        scores[name] = w[m].sum()
    top = max(scores, key=scores.get)
    return top if scores[top] >= 0.4 * sum(scores.values()) else "multicolor"

out = {}
for page in sorted(glob.glob("src/pages/paintings--*.html")):
    for src in re.findall(r'<figure class="artwork">\s*<img src="(/assets/img/[^"]+)"', open(page, encoding="utf-8").read()):
        f = "src" + src
        if os.path.exists(f):
            out[src] = family(f)
os.makedirs("src/assets/data", exist_ok=True)
json.dump(out, open("src/assets/data/painting-colors.json", "w"), indent=0, sort_keys=True)
from collections import Counter
print(len(out), Counter(out.values()).most_common())
