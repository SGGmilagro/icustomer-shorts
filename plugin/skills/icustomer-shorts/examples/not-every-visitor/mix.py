"""mix.py: original score + foley + voice for "Not every visitor is human" -> out/mix.wav (20.0 s, story + outro).
Score: 100 BPM, A minor pentatonic, synthesised in numpy (marimba, vibraphone, glockenspiel, pad, sine pulse).
Two sound families: AI ghosts are scattered (detuned, panned wide, airy); iReveal's sounds are one family (in key, centred).
Run with the library's python: "$LIB/.venv/bin/python" mix.py
"""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
D = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(D, '../..'))
sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, compress, limit

EVJ = json.load(open(os.path.join(D, 'events.json')))
EV = EVJ['ev']
TL = json.load(open(os.path.join(D, 'timeline.json')))
T, VO, TOTAL = TL['T'], TL['VO'], TL['TOTAL']
STORY = TL['DUR']
BEAT = 60 / TL['BPM']; SIX = BEAT / 4; BAR = BEAT * 4
rng = np.random.default_rng(2026)
N = int(round(TOTAL * SR))
mus = np.zeros((N, 2)); fol = np.zeros((N, 2)); amb = np.zeros((N, 2)); vox = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ── Timbres ──────────────────────────────────────────────────────────────
def sine(f, d, tau, ph=0): return np.sin(2 * np.pi * f * t_(d) + ph) * env_exp(d, tau)
def marimba(m, v=1.0, d=0.9):
    f = hz(m); tau = 0.42 * (440 / f) ** 0.35
    x = sine(f, d, tau) + sine(f * 3.93, d, tau * 0.18) * 0.28 + sine(f * 9.5, d, tau * 0.05) * 0.08
    x += lp(noise(d), 2500) * env_exp(d, 0.004) * 0.25
    return norm(x) * v
def vibes(m, v=1.0, d=2.4, bowed=False):
    f = hz(m); tt = t_(d); trem = 1 + 0.18 * np.sin(2 * np.pi * 5.2 * tt)
    if bowed:
        e = np.minimum(1, tt / 0.6) * np.exp(-np.maximum(0, tt - 0.6) / 1.4)
        x = (np.sin(2 * np.pi * f * tt) + 0.22 * np.sin(2 * np.pi * 4.0 * f * tt)) * e * trem
    else:
        x = (sine(f, d, 1.1) + sine(f * 4.0, d, 0.25) * 0.25 + sine(f * 10.0, d, 0.04) * 0.08) * trem
    return norm(x) * v
def glock(m, v=1.0, d=1.6):
    f = hz(m); x = sine(f, d, 0.6) + sine(f * 2.76, d, 0.18) * 0.3 + sine(f * 5.4, d, 0.06) * 0.15
    return norm(x) * v
def pad(ms, d, v=1.0, att=0.8, rel=1.2):
    tt = t_(d); x = np.zeros_like(tt)
    for i, m in enumerate(ms):
        f = hz(m)
        for det in (-0.004, 0.004):
            x += np.sin(2 * np.pi * f * (1 + det) * tt + i) + 0.3 * np.sin(2 * np.pi * 2 * f * (1 + det) * tt)
    x = lp(x, 2400)
    e = np.minimum(1, tt / att) * np.minimum(1, np.maximum(0, d - tt) / rel)
    return norm(x * e) * v
def pulse(m, v=1.0, d=0.5):
    f = hz(m); x = sine(f, d, 0.16) + sine(2 * f, d, 0.08) * 0.45 + sine(3 * f, d, 0.05) * 0.2   # harmonics so it speaks on phones
    return norm(x) * v

# Foley
def felt(v=1.0, f=320):
    d = .09; x = sine(f, d, .018) + lp(noise(d), 1400) * env_exp(d, .006) * .7 + sine(f * 2.01, d, .01) * .3
    return norm(x) * v
def tick(v=1.0):
    d = .03; return norm(bp(noise(d), 1500, 3200) * env_exp(d, .0025) + sine(2100, d, .004) * .6) * v
def glass(f, v=1.0, d=.45, bright=1.0):
    x = sine(f, d, d * .35) + sine(2 * f, d, d * .18) * .35 * bright + sine(2.76 * f, d, d * .1) * .22 * bright + hp(noise(d), 5000) * env_exp(d, .002) * .3
    return norm(x) * v
def whoosh(d=.3, lo=500, hi=4000, v=1.0, up=True):
    n = noise(d); out = np.zeros_like(n); L = len(n); step = 480
    for i in range(0, L, step):
        u = i / L; u = u if up else 1 - u; f = lo * (hi / lo) ** u
        w = min(step, L - i); seg = bp(n[max(0, i - 1500):i + w], f * .75, min(f * 1.3, SR / 2 - 100))[-w:]; out[i:i + w] = seg
    return norm(out * np.sin(np.pi * t_(d) / d) ** 1.5) * v
def airy(d=1.1, v=1.0):        # a ghost passing: breathy, detuned, no attack
    tt = t_(d); x = bp(noise(d), 2500, 6500) * np.sin(np.pi * tt / d) ** 2
    f = 1300 * 2 ** (rng.uniform(-0.6, 0.6) / 12)
    x = x * 0.6 + np.sin(2 * np.pi * f * tt) * np.sin(np.pi * tt / d) ** 3 * 0.25
    return norm(x) * v
def shimmer(d=1.3, v=1.0, up=True):
    tt = t_(d); x = np.zeros_like(tt)
    for i, m in enumerate([81, 88, 93, 96, 100]):
        on = (i / 5) * d * 0.5 if up else 0
        e = np.clip((tt - on) / 0.25, 0, 1) * np.exp(-np.maximum(0, tt - on) / (d * 0.7))
        x += np.sin(2 * np.pi * hz(m) * tt * (1 + 0.002 * np.sin(2 * np.pi * 3 * tt))) * e * 0.3
    x += hp(noise(d), 7000) * np.sin(np.pi * tt / d) * 0.25
    return norm(x) * v
def thump(v=1.0, f=70):
    d = .25; tt = t_(d); fr = f * (1 + 1.5 * np.exp(-tt / .02))
    return norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * env_exp(d, .07)) * v

def stereo_add(buf, x, at, gain=1.0, pan=0.0): add(buf, x.astype(np.float64), at, gain, max(-1, min(1, pan)))

# ── Score ────────────────────────────────────────────────────────────────
A_MIN = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]      # A minor pentatonic
PAT = [69, 64, 72, 64, 74, 64, 72, 67]                          # eighths
ADD = [{0, 3, 6}, {0, 2, 3, 4, 6}, set(range(8))]               # additive build: notes added per bar
t = 0.0
for bar in range(4):
    for i, m in enumerate(PAT):
        at = bar * BAR + i * BEAT / 2
        if at >= T['freeze'] - 0.01: break
        if i not in ADD[min(bar, 2)]: continue
        stereo_add(mus, marimba(m, 0.5 if i % 2 == 0 else 0.38), at, 1.0, 0.0)
        if bar >= 2 and i % 2 == 1: stereo_add(mus, marimba(m + 12, 0.18), at + SIX, 1.0, 0.15)   # sixteenth fill
    at = bar * BAR
    if at < T['freeze']: stereo_add(mus, pulse(45, 0.5), at, 1.0)
for b in range(0, 14):                                          # low pulse on beat 3 too from bar 2
    at = BAR + b * BEAT * 2 + BEAT * 2
    if at < T['freeze'] - 0.05 and (at % BAR) > 0.1: stereo_add(mus, pulse(45, 0.28, 0.35), at, 1.0)
# the light: bowed vibraphone + shimmer
stereo_add(mus, vibes(69, 0.55, 3.2, bowed=True), T['light'], 1.0, -0.1)
stereo_add(mus, vibes(76, 0.4, 3.2, bowed=True), T['light'] + 0.15, 1.0, 0.1)
# one chord, completed one note per row: People / Companies / AI
CH = [[57, 64], [72], [79, 83]]
for k, rt in enumerate(T['row']):
    for m in CH[k]: stereo_add(mus, vibes(m, 0.55, 3.0), rt, 1.0)
    stereo_add(mus, marimba(CH[k][-1], 0.4), rt, 1.0)
    if k == 2: stereo_add(mus, glock(88, 0.35), rt, 1.0)
pad_t0 = T['row'][0]
stereo_add(mus, pad([45, 57, 64, 72, 79, 83], TOTAL - pad_t0 - 0.15, 0.32, att=1.5, rel=1.6), pad_t0, 1.0)
# hold: a quiet ostinato in the iReveal family (one note per beat), then up with the light
for i in range(int((T['pale'] - 12.0) / (BEAT / 2))):
    at = 12.0 + i * BEAT / 2
    stereo_add(mus, marimba([69, 76, 72, 79][i % 4], 0.22), at, 1.0)
for i, m in enumerate([76, 79, 81, 84, 88, 91]):              # glockenspiel arpeggio up with the final light
    stereo_add(mus, glock(m, 0.28 + i * 0.03), T['pale'] - 0.05 + i * SIX, 1.0, -0.2 + i * 0.08)
# outro: settle, one final note
stereo_add(mus, vibes(69, 0.45, 3.4), STORY + 0.05, 1.0)
stereo_add(mus, marimba(57, 0.45, 1.6), STORY + 0.05, 1.0)
end_t = STORY + 2.05                                            # lands with the outro's CTA text
stereo_add(mus, vibes(81, 0.4, TOTAL - end_t), end_t, 1.0)
stereo_add(mus, glock(88, 0.2, TOTAL - end_t), end_t, 1.0)

# ── Foley from the picture's events ──────────────────────────────────────
land_i = 0
for e in EV:
    ty, at, pan = e['type'], e['t'], e.get('pan', 0)
    if ty == 'cursor_in': stereo_add(fol, felt(0.5, 360), at, 1.0, pan * 0.6)
    elif ty == 'click': stereo_add(fol, tick(0.35), at, 1.0, pan)
    elif ty == 'ai_step': stereo_add(fol, glass(hz(83) * 2 ** (rng.uniform(-0.45, 0.45) / 12), 0.22, .2, 1.4), at, 1.0, rng.uniform(-0.9, 0.9))
    elif ty == 'fold': stereo_add(fol, whoosh(0.32, 600, 3800, 0.45), at, 1.0)
    elif ty == 'bar_tick':
        stereo_add(fol, marimba(A_MIN[4 + e['bar'] % 7], 0.32, 0.5), at, 1.0, pan * 0.5)
        stereo_add(fol, felt(0.3, 300), at, 1.0, pan * 0.5)
    elif ty == 'ghost': stereo_add(fol, airy(e['dur'] * 0.9, 0.16), at, 1.0, rng.choice([-0.8, 0.8]))
    elif ty == 'light': stereo_add(fol, shimmer(1.5, 0.35), at - 2 / 30, 1.0)
    elif ty == 'land':
        m = {'p': 81, 'c': 76, 'a': 88}[e['kind']] + [0, 3, 5, 7][land_i % 4] * (1 if e['kind'] != 'a' else 0)
        stereo_add(fol, glass(hz(m), 0.07 if e['t'] < 12 else 0.12, .3), at, 1.0, 0.0); land_i += 1
    elif ty == 'tuck': stereo_add(fol, thump(0.35, 90), at, 1.0); stereo_add(fol, felt(0.3, 260), at, 1.0)
    elif ty == 'pale': stereo_add(fol, shimmer(1.1, 0.3), at, 1.0); stereo_add(fol, whoosh(0.9, 400, 6000, 0.22), at, 1.0)

# ── Ambience: quiet room + fan; a coil whine that grows through the "no trail" shot ──
room = lp(brown(STORY), 900); room = norm(room) * 0.03
amb[:len(room), 0] += room; amb[:len(room), 1] += np.roll(room, 911)
tt = np.arange(int(STORY * SR)) / SR
whine = np.sin(2 * np.pi * 3150 * tt) * (0.004 + 0.006 * np.clip((tt - T['h2']) / (T['freeze'] - T['h2']), 0, 1)) * (tt > T['h2']) * (tt < T['freeze'])
amb[:len(whine), 0] += whine; amb[:len(whine), 1] += whine
fade = np.clip((STORY - tt) / 1.2, 0, 1)                        # room goes under the music by the outro
amb[:len(tt)] *= fade[:, None]

# ── Voice: compressed, placed from the timeline ──────────────────────────
VD = os.path.join(D, 'voices')
vmask = np.zeros(N)
for lid, at in VO.items():
    x, sr = sf.read(os.path.join(VD, f'{lid}.wav'), dtype='float64')
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = resample_poly(x, SR, sr)
    x = hp(x, 90); x = compress(x / max(1e-9, np.abs(x).max()) * 0.8, thr=.2, ratio=3.0)
    stereo_add(vox, x, at, 1.0)
    s, e = int(at * SR), min(N, int(at * SR) + len(x)); vmask[s:e] = 1

# ducking: music -8 dB, foley -4 dB under voice (smoothed)
from scipy.ndimage import uniform_filter1d
vm = uniform_filter1d(vmask, size=int(0.18 * SR))
duck_m = 10 ** (-8 * vm / 20); duck_f = 10 ** (-4 * vm / 20)
mus *= duck_m[:, None]; fol *= duck_f[:, None]

# balance by RMS: voice ~10 dB over music
def rms(x): return np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-6] ** 2)) if np.any(np.abs(x) > 1e-6) else 1e-9
v_r = rms(vox); m_r = rms(mus)
mus *= (v_r / m_r) * 10 ** (-8 / 20)
fol *= (v_r / max(rms(fol), 1e-9)) * 10 ** (-13 / 20)
amb *= (v_r / max(rms(amb), 1e-9)) * 10 ** (-30 / 20)

mix = vox + mus + fol + amb
# digital silence on every track during the freeze (with 4 ms edges)
s0, s1 = int(T['freeze'] * SR), int(T['light'] * SR) - int(2 / 30 * SR)
ramp = int(0.004 * SR)
g = np.ones(N); g[s0:s1] = 0; g[s0 - ramp:s0] = np.linspace(1, 0, ramp); g[s1:s1 + ramp] = np.minimum(g[s1:s1 + ramp], np.linspace(0, 1, ramp))
mix *= g[:, None]
# tail: fade the last 0.35 s
tl = int(0.35 * SR); mix[-tl:] *= np.linspace(1, 0, tl)[:, None]
mix = mix / max(1e-9, np.abs(mix).max()) * 0.89
mix = np.stack([limit(mix[:, 0], .89), limit(mix[:, 1], .89)], 1)
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print('mix.wav', round(len(mix) / SR, 3), 's')
