"""mixkit.py: what every Short's mix shares. mix.py imports it, writes the score and foley, then calls finish().
Loads timeline.json + events.json, gives four stereo buses (mus, fol, amb, vox), numpy instruments and foley,
and finish(): voice placement, ducking under the voice, balance, digital silence for the freeze, limiter -> out/mix.wav.
Run with the library's python: "$LIB/.venv/bin/python" mix.py  (LIB = the Lemo-Opuscar library folder)
"""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import uniform_filter1d
D = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or os.path.expanduser('~/.icustomer-shorts/lemo-opuscar')
sys.path.insert(0, LIB)
from core.audio.sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, add, compress, limit

EV = json.load(open(os.path.join(D, 'events.json')))['ev']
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
def airy(d=1.1, v=1.0):        # breathy, detuned, no attack (an "uncounted" presence)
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

def room_tone(level=1.0):
    """quiet room under the story, fading out before the outro."""
    room = norm(lp(brown(STORY), 900)) * 0.03 * level
    amb[:len(room), 0] += room; amb[:len(room), 1] += np.roll(room, 911)
    tt = np.arange(len(room)) / SR
    amb[:len(room)] *= np.clip((STORY - tt) / 1.2, 0, 1)[:, None]

def finish(silence=None, music_db=-8, foley_db=-13, out='mix.wav'):
    """voice from voices/<id>.wav at VO times; music -8 dB / foley -4 dB under the voice; balance by RMS;
    silence=(t0, t1): digital zero on every bus (the freeze); limiter at -1 dBFS; writes out/<out>."""
    global mus, fol, amb, vox
    vmask = np.zeros(N)
    for lid, at in VO.items():
        x, sr = sf.read(os.path.join(D, 'voices', f'{lid}.wav'), dtype='float64')
        if x.ndim > 1: x = x.mean(1)
        if sr != SR: x = resample_poly(x, SR, sr)
        x = hp(x, 90); x = compress(x / max(1e-9, np.abs(x).max()) * 0.8, thr=.2, ratio=3.0)
        stereo_add(vox, x, at, 1.0)
        s, e = int(at * SR), min(N, int(at * SR) + len(x)); vmask[s:e] = 1
    vm = uniform_filter1d(vmask, size=int(0.18 * SR))
    mus *= (10 ** (-8 * vm / 20))[:, None]; fol *= (10 ** (-4 * vm / 20))[:, None]
    def rms(x): return np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-6] ** 2)) if np.any(np.abs(x) > 1e-6) else 1e-9
    v_r = rms(vox)
    if np.any(mus): mus *= (v_r / rms(mus)) * 10 ** (music_db / 20)
    if np.any(fol): fol *= (v_r / rms(fol)) * 10 ** (foley_db / 20)
    if np.any(amb): amb *= (v_r / rms(amb)) * 10 ** (-30 / 20)
    mix = vox + mus + fol + amb
    if silence:
        s0, s1 = int(silence[0] * SR), int(silence[1] * SR); ramp = int(0.004 * SR)
        g = np.ones(N); g[s0:s1] = 0; g[s0 - ramp:s0] = np.linspace(1, 0, ramp); g[s1:s1 + ramp] = np.minimum(g[s1:s1 + ramp], np.linspace(0, 1, ramp))
        mix *= g[:, None]
    tl = int(0.35 * SR); mix[-tl:] *= np.linspace(1, 0, tl)[:, None]
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.89
    mix = np.stack([limit(mix[:, 0], .89), limit(mix[:, 1], .89)], 1)
    os.makedirs(os.path.join(D, 'out'), exist_ok=True)
    sf.write(os.path.join(D, 'out', out), mix.astype(np.float32), SR, subtype='PCM_24')
    print(out, round(len(mix) / SR, 3), 's')
