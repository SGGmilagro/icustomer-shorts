"""qa.py <video.mp4>: the delivery checks. Prints PASS/FAIL per check and writes two sheets to look at:
out/qa_sheet.jpg (14 frames across the film) and out/qa_safe.jpg (frames with the safe zone and button rail drawn on)."""
import os, sys, json, re, subprocess, numpy as np
from PIL import Image, ImageDraw
V = os.path.abspath(sys.argv[1]); D = os.path.dirname(V); OUT = os.path.join(D, 'out'); os.makedirs(OUT, exist_ok=True)
TL = json.load(open(os.path.join(D, 'timeline.json'))); T = TL['T']
res = []
def check(name, ok, detail): res.append((name, ok, detail))
def run(*a): return subprocess.run(a, capture_output=True, text=True)

p = run('ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,nb_read_frames:format=duration', '-of', 'json', V)
info = json.loads(p.stdout); st = info['streams'][0]; dur = float(info['format']['duration'])
check('size 1080x1920', (st['width'], st['height']) == (1080, 1920), f"{st['width']}x{st['height']}")
check('600 frames / 20.0 s', int(st['nb_read_frames']) == 600 and abs(dur - 20.0) < 0.02, f"{st['nb_read_frames']} frames, {dur:.3f} s")
p = run('ffmpeg', '-hide_banner', '-i', V, '-vf', 'blackdetect=d=0.03:pix_th=0.02', '-an', '-f', 'null', '-')
nb = p.stderr.count('black_start'); check('no black frames', nb == 0, f'{nb} black segments')
p = run('ffmpeg', '-hide_banner', '-nostats', '-i', V, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-')
I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', p.stderr)[-1]); TP = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', p.stderr)[-1])
check('loudness −14 LUFS (±1)', abs(I + 14) <= 1, f'{I} LUFS'); check('true peak ≤ −1 dBFS', TP <= -1.0, f'{TP} dBFS')
if 'freeze' in T and 'thaw' in T and os.path.exists(os.path.join(OUT, 'mix.wav')):
    import soundfile as sf
    x, sr = sf.read(os.path.join(OUT, 'mix.wav')); s = x[int((T['freeze'] + 0.01) * sr):int((T['thaw'] - 0.01) * sr)]
    pk = 20 * np.log10(max(np.abs(s).max(), 1e-9)); check('freeze is digital silence', pk < -90, f'peak {pk:.0f} dB')
def frame(n, path):
    run('ffmpeg', '-v', 'error', '-y', '-i', V, '-vf', f"select=eq(n\\,{n})", '-fps_mode', 'passthrough', '-frames:v', '1', path)
    return np.asarray(Image.open(path).convert('RGB')).astype(int)
a, b = frame(475, os.path.join(OUT, 'tmp_475.png')), frame(476, os.path.join(OUT, 'tmp_476.png'))
jd = np.abs(a[:, 120:] - b[:, 120:]).mean(); check('join into outro is seamless', jd < 3, f'mean diff {jd:.2f}/255 (left 120 px excluded: the outro’s own first-frame strip)')
# sheets
times = [0, 1.5, 3, 4.5, 6, 7, 8.5, 10, 11.5, 13, 14.5, 15.4, 17, 19.5]
ims = []
for t in times:
    f = os.path.join(OUT, f'tmp_t{t}.jpg'); run('ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', V, '-frames:v', '1', f); ims.append(Image.open(f).convert('RGB'))
tw, th = 270, 480; sh = Image.new('RGB', (7 * tw, 2 * (th + 28)), (14, 15, 19)); d = ImageDraw.Draw(sh)
for i, (t, im) in enumerate(zip(times, ims)):
    x, y = (i % 7) * tw, (i // 7) * (th + 28); sh.paste(im.resize((tw, th)), (x, y + 28)); d.text((x + 6, y + 6), f'{t:.1f} s', fill=(200, 205, 216))
sh.save(os.path.join(OUT, 'qa_sheet.jpg'), quality=88)
safe = Image.new('RGB', (4 * 360, 640))
for i, t in enumerate([0.5, 4.5, 9.0, 12.5]):
    f = os.path.join(OUT, f'tmp_s{t}.jpg'); run('ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', V, '-frames:v', '1', f)
    im = Image.open(f).convert('RGB'); dd = ImageDraw.Draw(im)
    dd.rectangle([90, 220, 990, 1440], outline=(0, 255, 80), width=5); dd.rectangle([880, 1000, 1080, 1920], outline=(255, 60, 60), width=5)
    safe.paste(im.resize((360, 640)), (i * 360, 0))
safe.save(os.path.join(OUT, 'qa_safe.jpg'), quality=88)
for f in os.listdir(OUT):
    if f.startswith('tmp_'): os.remove(os.path.join(OUT, f))
w = max(len(r[0]) for r in res)
for name, ok, det in res: print(f"{'PASS' if ok else 'FAIL'}  {name:<{w}}  {det}")
print('look at:', os.path.join(OUT, 'qa_sheet.jpg'), 'and', os.path.join(OUT, 'qa_safe.jpg'), '(text inside green, nothing essential in red)')
sys.exit(0 if all(r[1] for r in res) else 1)
