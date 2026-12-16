"""mix.py: original score + foley + voice for "Your budget trains their model" -> out/mix.wav (20.0 s, story + outro).
Score: 100 BPM, D minor pentatonic, synthesised in numpy (marimba, vibraphone, glockenspiel, pad, sine pulse).
Two sound families: coins are scattered (detuned clinks, panned wide); Growth Brain's sounds are one family (in key, centred).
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

# ── Score: D minor pentatonic; a four-note loop that grows a voice each lap ──
D_MIN = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77]
FIG = [62, 57, 65, 57, 67, 57, 65, 60]                          # eighths: the "their model" figure
for bar in range(3):
    for i, m in enumerate(FIG):
        at = bar * BAR + i * BEAT / 2
        if at >= T['freeze'] - 0.01: break
        stereo_add(mus, marimba(m, 0.46 if i % 2 == 0 else 0.32), at, 1.0, 0.0)
    at = bar * BAR
    if at < T['freeze']: stereo_add(mus, pulse(38, 0.5), at, 1.0)
    if at + BEAT * 2 < T['freeze']: stereo_add(mus, pulse(38, 0.3, 0.35), at + BEAT * 2, 1.0)
# box hum (theirs): rises until the freeze
tt = np.arange(int(T['freeze'] * SR)) / SR
hum = (np.sin(2 * np.pi * 73.4 * tt) + 0.4 * np.sin(2 * np.pi * 146.8 * tt) + 0.15 * np.sin(2 * np.pi * 220.2 * tt)) * (0.15 + 0.85 * tt / T['freeze']) * 0.12
mus[:len(hum), 0] += hum; mus[:len(hum), 1] += hum
# after the silence: the box switches off, coins gather in a rising swirl, the ID locks on a chord
gs = [e for e in EV if e['type'] == 'gather']
for i, e in enumerate(gs):
    stereo_add(mus, glass(hz(D_MIN[min(len(D_MIN) - 1, 4 + i * 8 // max(1, len(gs)))]), 0.10, .3), e['t'], 1.0, rng.uniform(-0.3, 0.3))
stereo_add(mus, vibes(62, 0.5, 3.0), T['idLock'], 1.0, -0.1)
stereo_add(mus, vibes(69, 0.4, 3.0), T['idLock'], 1.0, 0.1)
stereo_add(mus, marimba(50, 0.45, 1.4), T['idLock'], 1.0)
stereo_add(mus, pad([38, 50, 57, 62, 65, 72], TOTAL - T['idLock'] - 0.1, 0.3, att=1.6, rel=1.6), T['idLock'], 1.0)
# the loop: one vibraphone note per step (D F A C)
LOOP = [62, 65, 69, 72]
for k, st in enumerate(T['steps']):
    stereo_add(mus, vibes(LOOP[k], 0.55, 2.6), st, 1.0, [-0.3, 0.3, 0.3, -0.3][k])
# each lap the same four notes come round, one voice added per lap
n = 0
while T['lapStart'] + n * T['lap'] < T['pale'] + 0.2:
    l0 = T['lapStart'] + n * T['lap']
    for k in range(4):
        at = l0 + (k + 1) * T['lap'] / 4 - T['lap'] / 4
        stereo_add(mus, vibes(LOOP[k], 0.28, 1.6), at, 1.0, [-0.3, 0.3, 0.3, -0.3][k])
        if n >= 1: stereo_add(mus, marimba(LOOP[k] - 12, 0.26), at, 1.0)
        if n >= 2: stereo_add(mus, glock(LOOP[k] + 12, 0.16), at + SIX, 1.0)
    n += 1
for i, m in enumerate([69, 72, 74, 77, 81, 84]):              # glockenspiel up with the final light
    stereo_add(mus, glock(m, 0.28 + i * 0.03), T['pale'] - 0.05 + i * SIX, 1.0, -0.2 + i * 0.08)
stereo_add(mus, vibes(62, 0.45, 3.4), STORY + 0.05, 1.0)
stereo_add(mus, marimba(50, 0.45, 1.6), STORY + 0.05, 1.0)
end_t = STORY + 2.05                                            # lands with the outro's CTA text
stereo_add(mus, vibes(74, 0.4, TOTAL - end_t), end_t, 1.0)
stereo_add(mus, glock(81, 0.2, TOTAL - end_t), end_t, 1.0)

# ── Foley from the picture's events ──────────────────────────────────────
def clink(v=1.0):              # a coin: scattered family (detuned, random pan)
    f = 2600 * 2 ** (rng.uniform(-0.8, 0.8) / 12)
    return glass(f, v, .18, 1.6)
for e in EV:
    ty, at, pan = e['type'], e['t'], e.get('pan', 0)
    if ty == 'coin_in': stereo_add(fol, clink(0.13), at, 1.0, max(-1, min(1, pan * 0.8 + rng.uniform(-0.2, 0.2))))
    elif ty == 'box_off':
        stereo_add(fol, thump(0.5, 80), at, 1.0)
        d = .45; tt2 = t_(d); fr = 900 * np.exp(-tt2 / 0.12) + 60
        stereo_add(fol, norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * env_exp(d, .15)) * 0.35, at + 0.05, 1.0)
    elif ty == 'id_lock': stereo_add(fol, felt(0.5, 300), at, 1.0); stereo_add(fol, shimmer(1.2, 0.25), at - 0.05, 1.0)
    elif ty == 'ring': stereo_add(fol, whoosh(1.0, 300, 2400, 0.18), at, 1.0)
    elif ty == 'pill_in': stereo_add(fol, felt(0.3, 340), at, 1.0, [-0.4, 0.4, 0.4, -0.4][e['k']])
    elif ty == 'step': stereo_add(fol, tick(0.25), at, 1.0, [-0.4, 0.4, 0.4, -0.4][e['k']])
    elif ty == 'lap': stereo_add(fol, glass(hz(86), 0.10, .35), at, 1.0)
    elif ty == 'pale': stereo_add(fol, shimmer(1.1, 0.3), at, 1.0); stereo_add(fol, whoosh(0.9, 400, 6000, 0.22), at, 1.0)

# ── Ambience: quiet room + fan; a coil whine that grows through the "no trail" shot ──
room = lp(brown(STORY), 900); room = norm(room) * 0.03
amb[:len(room), 0] += room; amb[:len(room), 1] += np.roll(room, 911)
tt = np.arange(int(STORY * SR)) / SR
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
s0, s1 = int(T['freeze'] * SR), int(T['thaw'] * SR)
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
