"""storyboard.py: tile key frames into one sheet for approval, with shot, time, framing, action and voice under each.
Fill storyboard.json, render the stills it names (sh build.sh stills 0 3 6.2 …), then: "$LIB/.venv/bin/python" storyboard.py
storyboard.json: {"title": "...", "subtitle": "...", "panels": [{"still": "stills/t_0.jpg", "n": "1", "time": "0–3.2 s",
  "framing": "Medium · slow push", "what": "...", "vo": "VO: \"...\""}, …]}  still "outro" = the outro's last frame."""
import os, json
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__))
SB = json.load(open(os.path.join(D, 'storyboard.json')))
def font(px, wt=500):
    f = ImageFont.truetype(os.path.join(D, 'fonts/Inter.ttf'), px)
    for axes in ([14, wt], [wt]):
        try: f.set_variation_by_axes(axes); break
        except Exception: pass
    return f
P = SB['panels']
TW, TH, CAP, PAD, HEAD = 300, 533, 250, 24, 150
COLS = min(6, len(P)); rows = (len(P) + COLS - 1) // COLS
S = Image.new('RGB', (PAD + COLS * (TW + PAD), HEAD + rows * (TH + CAP + PAD) + PAD), (14, 15, 19)); d = ImageDraw.Draw(S)
d.text((PAD, 30), SB['title'], font=font(38, 650), fill=(236, 238, 244))
d.text((PAD, 86), SB.get('subtitle', 'Dark Tech Keynote · 1080×1920 · 30 fps · 20.0 s (15.87 s story + 4.13 s supplied outro) · accent #2966BC'), font=font(24, 450), fill=(150, 157, 172))
def wrap(text, f, w):
    out, line = [], ''
    for word in text.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=f) > w and line: out.append(line); line = word
        else: line = t
    return out + ([line] if line else [])
for i, p in enumerate(P):
    x = PAD + (i % COLS) * (TW + PAD); y = HEAD + (i // COLS) * (TH + CAP + PAD)
    src = os.path.join(D, 'assets/outro-final-frame.png') if p['still'] == 'outro' else os.path.join(D, p['still'])
    S.paste(Image.open(src).convert('RGB').resize((TW, TH), Image.LANCZOS), (x, y)); d.rectangle([x, y, x + TW - 1, y + TH - 1], outline=(52, 56, 68))
    cy = y + TH + 12
    d.text((x, cy), f"{p.get('n', i + 1)}  {p.get('time', '')}", font=font(24, 650), fill=(110, 159, 230)); cy += 32
    d.text((x, cy), p.get('framing', ''), font=font(19, 550), fill=(200, 205, 216)); cy += 28
    for l in wrap(p.get('what', ''), font(18, 420), TW)[:5]: d.text((x, cy), l, font=font(18, 420), fill=(160, 166, 180)); cy += 23
    cy += 4
    for l in wrap(p.get('vo', ''), font(18, 500), TW)[:3]: d.text((x, cy), l, font=font(18, 500), fill=(226, 229, 236)); cy += 23
S.save(os.path.join(D, 'storyboard.jpg'), quality=90); print(os.path.join(D, 'storyboard.jpg'), S.size)
