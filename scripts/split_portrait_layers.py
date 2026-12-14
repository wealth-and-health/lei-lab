"""Split a finished ink-and-gold portrait (on cream paper) into the layers the homepage animates.

    python scripts/split_portrait_layers.py img/portrait/nobel-drawn.png

Writes into img/portrait/ (all the same size, aspect 9:10, aligned pixel for pixel):
  nobel.png        the portrait, cropped to 9:10 on its own paper   (About section)
  nobel-ink.png    black ink only, transparent background          (homepage layer 1)
  nobel-gold.png   gold leaf only, transparent background          (homepage layer 2)
Needs: opencv-python, numpy
"""
import sys, pathlib
import cv2, numpy as np

src = pathlib.Path(sys.argv[1])
out = pathlib.Path('img/portrait')
img = cv2.imread(str(src), cv2.IMREAD_COLOR)
H, W = img.shape[:2]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]

# paper colour = median of the border
border = np.concatenate([img[:12].reshape(-1, 3), img[-12:].reshape(-1, 3), img[:, :12].reshape(-1, 3), img[:, -12:].reshape(-1, 3)])
paper = np.median(border, axis=0)

# ink: dark and not gold.  alpha ramps from v=150 (none) to v=70 (full)
ink_a = np.clip((150 - v) / 80, 0, 1) * (1 - np.clip((s - 120) / 60, 0, 1) * (v > 110))
# gold: warm hue (yellow-orange, OpenCV hue 8-35), clearly saturated
gold_a = np.clip((s - 45) / 50, 0, 1) * ((h > 8) & (h < 35)) * np.clip((v - 70) / 40, 0, 1)
gold_a = np.clip(gold_a - ink_a, 0, 1)
ink_a = cv2.GaussianBlur(ink_a.astype(np.float32), (0, 0), .5)
gold_a = cv2.GaussianBlur(gold_a.astype(np.float32), (0, 0), .5)

# crop: bounding box of the drawing + margin, then grow to 9:10
ys, xs = np.where((ink_a > .3) | (gold_a > .3))
mx = int(.05 * W)
x0, x1, y0, y1 = max(0, xs.min() - mx), min(W, xs.max() + mx), max(0, ys.min() - mx), min(H, ys.max() + 4)
bw, bh = x1 - x0, y1 - y0
if bw / bh < .9: nw = int(bh * .9); x0 -= (nw - bw) // 2; x1 = x0 + nw
else: nh = int(bw / .9); y0 -= (nh - bh); y1 = y0 + nh          # extra space goes on top: the bust stays on the bottom edge
pad = max(0, -x0, -y0, x1 - W, y1 - H)
if pad:
    img = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=paper.tolist())
    ink_a = cv2.copyMakeBorder(ink_a, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    gold_a = cv2.copyMakeBorder(gold_a, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    x0 += pad; x1 += pad; y0 += pad; y1 += pad
size = (990, 1100)
crop = lambda a: cv2.resize(a[y0:y1, x0:x1], size, interpolation=cv2.INTER_AREA)
full, ia, ga, col = crop(img), crop(ink_a), crop(gold_a), crop(img).astype(np.float32)

def rgba(c, a):
    o = np.zeros((size[1], size[0], 4), np.uint8); o[..., :3] = np.clip(c, 0, 255); o[..., 3] = np.clip(a * 255, 0, 255); return o
cv2.imwrite(str(out / 'nobel.png'), full)
cv2.imwrite(str(out / 'nobel-ink.png'), rgba(np.broadcast_to(np.array([22, 20, 18], np.float32), col.shape), ia))
cv2.imwrite(str(out / 'nobel-gold.png'), rgba(col, ga))
print('written nobel.png / nobel-ink.png / nobel-gold.png', size, '| ink px', int((ia > .5).sum()), '| gold px', int((ga > .5).sum()))
