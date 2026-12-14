"""Ink-and-gold-leaf portrait (the style of the Nobel laureate portraits) from the advisor's sticker portrait.

    python scripts/make_nobel_portrait.py [img/portrait/source.jpg]

Writes into img/portrait/
  nobel.png        finished portrait on cream paper   (About section, sharing image)
  nobel-ink.png    black brush/ink layer, transparent (hero animation, layer 1)
  nobel-gold.png   gold-leaf layer, transparent       (hero animation, layer 2)
Needs: opencv-python, numpy, Pillow
"""
import sys, pathlib
import cv2, numpy as np

src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'img/portrait/source.jpg')
out = src.parent
rng = np.random.default_rng(7)
img = cv2.imread(str(src))
img = cv2.resize(img, None, fx=1000 / img.shape[1], fy=1000 / img.shape[1], interpolation=cv2.INTER_AREA)
H, W = img.shape[:2]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
h, s, v = [hsv[..., i].astype(np.float32) for i in range(3)]
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)

def noise(scale, seed):
    r = np.random.default_rng(seed).random((H // scale + 2, W // scale + 2)).astype(np.float32)
    return cv2.resize(r, (W, H), interpolation=cv2.INTER_CUBIC)

# ---- subject mask: remove white background + white sticker margin connected to the border
white = ((v > 175) & (s < 32)).astype(np.uint8)
ff = white.copy(); m2 = np.zeros((H + 2, W + 2), np.uint8)
for p in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
    if ff[p[1], p[0]] == 1: cv2.floodFill(ff, m2, p, 2)
M = (ff != 2).astype(np.uint8)
M = cv2.morphologyEx(M, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
M = cv2.erode(M, np.ones((9, 9), np.uint8))           # drop the grey sticker outline
n, lab, st, _ = cv2.connectedComponentsWithStats(M)
M = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
Mb = M.astype(bool)

sweater = Mb & (h > 95) & (h < 135) & (s > 55)
sweater = cv2.morphologyEx(sweater.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)).astype(bool) & Mb
hair = Mb & ~sweater & (v < 115) & (s < 170)
hair = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
skin = Mb & ~sweater & ~hair

# ---- ink
g1 = cv2.GaussianBlur(gray, (0, 0), 1.2); g2 = cv2.GaussianBlur(gray, (0, 0), 1.2 * 1.7)
dog = g1 - g2
ink = np.zeros((H, W), np.float32)
ink[skin & (dog < -3.6)] = 1                      # facial features: only the strong lines
# nose: a crisper, slightly heavier line (nose sits at ~ x .42-.55, y .30-.40 of the source)
yy, xx = np.mgrid[0:H, 0:W]
nose = (((xx - W * .476) / (W * .075)) ** 2 + ((yy - H * .392) / (H * .055)) ** 2) < 1
nl = (skin & nose & (dog < -1.6)).astype(np.uint8)
nl = cv2.morphologyEx(nl, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
ink[cv2.dilate(nl, np.ones((2, 2), np.uint8)) > 0] = 1
ink[sweater & (dog < -5.5)] = 1                     # a few folds in the sweater
# hair: dark strands become solid black brush, light strands stay paper with a fine line
hl = cv2.GaussianBlur(gray, (0, 0), 1.0)
thr = np.percentile(hl[hair], 62) if hair.any() else 60
ink[hair & (hl < thr)] = 1
ink[hair & (dog < -2.2)] = 1
# outlines: silhouette + neckline, brush-like varying width
def outline(mask, w):
    m = mask.astype(np.uint8)
    edge = cv2.morphologyEx(m, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32)
    k = cv2.GaussianBlur(edge, (0, 0), w) * (0.35 + 1.3 * noise(45, 3))
    return (k > 0.2).astype(np.float32)
ink = np.maximum(ink, outline(Mb, 1.6))
ink = np.maximum(ink, outline(sweater, 1.8) * (~hair))
# clean speckles, soften
ink = cv2.morphologyEx((ink > .5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(np.float32)
nlab, labs, st, _ = cv2.connectedComponentsWithStats(ink.astype(np.uint8))
small = st[:, cv2.CC_STAT_AREA] < 14; small[0] = False
ink[small[labs]] = 0
ink = cv2.GaussianBlur(ink, (0, 0), .7)
ink = np.clip(ink * 1.4, 0, 1)

# ---- gold leaf: shadow side of the face & neck, lips
L = cv2.GaussianBlur(gray, (0, 0), 4.5)
sk = skin & (cv2.erode(skin.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)
t = np.percentile(L[sk], 22)
gold = (sk & (L < t)).astype(np.float32)
lips = skin & (((h < 9) | (h > 170)) & (s > 85))
gold = np.maximum(gold, lips.astype(np.float32))
gold = cv2.GaussianBlur(gold, (0, 0), 2.2)
gold = (gold * (0.82 + 0.36 * noise(12, 5)) > .5).astype(np.float32)       # ragged leaf edges
gold = cv2.morphologyEx(gold, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
nl2, lb2, st2, _ = cv2.connectedComponentsWithStats((gold > .5).astype(np.uint8))
tiny = st2[:, cv2.CC_STAT_AREA] < 900; tiny[0] = False
gold[tiny[lb2]] = 0                                                    # no isolated gold specks on the face
gold[(nose & (lb2 > 0)) & ~lips] *= 0.0                                # keep the nose clean so its line reads
gold = cv2.GaussianBlur(gold, (0, 0), .8)
gold *= (1 - np.clip(ink * 1.2, 0, 1))

# gold leaf colour: deeper in the darkest shadows, bright where light hits, with leaf facets & cracks
dark = np.clip((t - L) / max(1, t - np.percentile(L[sk], 5)), 0, 1)
facets = noise(26, 11); cracks = (np.abs(noise(9, 13) - .5) < .02).astype(np.float32)
lo = np.array([34, 112, 168], np.float32); hi = np.array([128, 214, 244], np.float32)   # BGR
mix = np.clip(.72 - dark * .6 + (facets - .5) * .3, 0, 1)[..., None]
gold_rgb = lo * (1 - mix) + hi * mix
gold_rgb = gold_rgb * (1 - .08 * cracks[..., None])

# ---- compose on cream paper
paper = np.array([224, 236, 243], np.float32)          # BGR of #f3ece0
grain = (noise(2, 17) - .5) * 6 + (noise(80, 19) - .5) * 4
canvas = np.ones((H, W, 3), np.float32) * paper + grain[..., None]
canvas = canvas * (1 - gold[..., None]) + gold_rgb * gold[..., None]
inkc = np.array([22, 20, 18], np.float32)
canvas = canvas * (1 - ink[..., None]) + inkc * ink[..., None]

ys, xs = np.where(Mb); pad = 40
y0, y1, x0, x1 = max(0, ys.min() - pad), min(H, ys.max() + 6), max(0, xs.min() - pad), min(W, xs.max() + pad)
crop = lambda a: a[y0:y1, x0:x1]
cv2.imwrite(str(out / 'nobel.png'), crop(np.clip(canvas, 0, 255)).astype(np.uint8))
def rgba(col, a):
    o = np.zeros((H, W, 4), np.uint8); o[..., :3] = np.clip(col, 0, 255); o[..., 3] = np.clip(a * 255, 0, 255); return crop(o)
cv2.imwrite(str(out / 'nobel-ink.png'), rgba(np.broadcast_to(inkc, (H, W, 3)), ink))
cv2.imwrite(str(out / 'nobel-gold.png'), rgba(gold_rgb, gold))
print('written', out / 'nobel.png', crop(canvas).shape)
