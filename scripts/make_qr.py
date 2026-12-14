"""Make the QR codes for the site.

    python -m pip install segno pillow
    python scripts/make_qr.py https://<user>.github.io/<repo>/

Writes:
  qr/qr-gold.png   black card with a gold QR (for slides / phone screens)
  qr/qr-print.png  plain black-on-white QR, large (for printing)
  qr/qr.svg        vector version for posters

The QR only stores the URL. Editing the website later never changes the code,
as long as the site stays at the same address.
"""
import sys, pathlib, io
import segno
from PIL import Image, ImageDraw, ImageFont

url = sys.argv[1] if len(sys.argv) > 1 else None
if not url:
    sys.exit('usage: python scripts/make_qr.py <site url>')

out = pathlib.Path(__file__).resolve().parent.parent / 'qr'
out.mkdir(exist_ok=True)
qr = segno.make(url, error='h')
qr.save(out / 'qr.svg', scale=12, border=4)
qr.save(out / 'qr-print.png', scale=24, border=4)

# gold card
buf = io.BytesIO(); qr.save(buf, kind='png', scale=20, border=3, dark='#0b0a08', light='#f3e2b0'); buf.seek(0)
code = Image.open(buf).convert('RGB')
W, H = 1200, 1500
card = Image.new('RGB', (W, H), '#0b0a08'); d = ImageDraw.Draw(card)
size = 860; code = code.resize((size, size), Image.NEAREST)
x0, y0 = (W - size) // 2, 330
d.rectangle([x0 - 22, y0 - 22, x0 + size + 22, y0 + size + 22], outline='#c9a447', width=3)
card.paste(code, (x0, y0))

def font(names, s):
    for n in names:
        try: return ImageFont.truetype(n, s)
        except OSError: pass
    return ImageFont.load_default()
serif = font(['georgia.ttf', 'times.ttf', 'DejaVuSerif.ttf'], 86)
cjk = font(['msyh.ttc', 'simsun.ttc', 'NotoSansCJK-Regular.ttc', 'PingFang.ttc'], 40)
small = font(['consola.ttf', 'cour.ttf', 'DejaVuSansMono.ttf'], 30)
def center(y, txt, f, fill):
    w = d.textlength(txt, font=f); d.text(((W - w) / 2, y), txt, font=f, fill=fill)
center(100, 'LEI Lab', serif, '#f0d27a')
center(215, '雷中方 教授 · 筑波大学', cjk, '#d8cfbb')
center(y0 + size + 70, '扫码查看  ·  Scan to visit', cjk, '#d9b457')
center(y0 + size + 135, url.replace('https://', ''), small, '#7d7464')
card.save(out / 'qr-gold.png')
print('wrote', *(p.name for p in sorted(out.iterdir())))
