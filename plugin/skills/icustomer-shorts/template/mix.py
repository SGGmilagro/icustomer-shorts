"""mix.py: score + foley for THIS Short. Everything shared (instruments, voice, ducking, freeze silence, limiter) is in mixkit.py.
Template score: 100 BPM, A minor pentatonic. A marimba figure under the problem, silence at the freeze,
the turn lands on a low note + chord, one vibraphone note per row, a rising glockenspiel into the hand-off,
a final note with the outro's "Start Free Today" (STORY + ~2.05 s). Replace the figure and cues with your story's.
"""
from mixkit import *

# ── Score ─────────────────────────────────────────────────────────────────
A_MIN = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79]
FIG = [69, 64, 72, 64, 74, 64, 72, 67]                       # eighth notes until the freeze
for bar in range(4):
    for i, m in enumerate(FIG):
        at = bar * BAR + i * BEAT / 2
        if at >= T['freeze'] - 0.02: break
        stereo_add(mus, marimba(m, 0.45 if i % 2 == 0 else 0.3), at)
    if bar * BAR < T['freeze']: stereo_add(mus, pulse(45, 0.5), bar * BAR)
# the turn: first sound after the silence
stereo_add(mus, marimba(45, 0.5, 1.4), T['thaw'])
stereo_add(mus, vibes(69, 0.45, 3.0), T['thaw'], 1.0, -0.1)
stereo_add(mus, pad([45, 57, 64, 69, 72], TOTAL - T['thaw'] - 0.1, 0.3, att=1.6, rel=1.6), T['thaw'])
for k, at in enumerate(T['rows']):                            # one note per row, a chord building
    stereo_add(mus, vibes([72, 76, 79][k], 0.5, 2.6), at, 1.0, [-0.3, 0.3, 0.0][k])
for i, m in enumerate([69, 72, 74, 76, 79, 81]):              # up with the light sweep
    stereo_add(mus, glock(m, 0.28 + i * 0.03), T['pale'] - 0.05 + i * SIX, 1.0, -0.2 + i * 0.08)
stereo_add(mus, vibes(69, 0.45, 3.4), STORY + 0.05)
end_t = STORY + 2.05                                          # lands with the outro's CTA text
stereo_add(mus, vibes(76, 0.4, TOTAL - end_t), end_t)
stereo_add(mus, glock(81, 0.2, TOTAL - end_t), end_t)

# ── Foley from the picture's events (film.js buildEvents → events.json) ───
for e in EV:
    ty, at = e['type'], e['t']
    if ty == 'turn': stereo_add(fol, thump(0.5, 80), at)
    elif ty == 'row': stereo_add(fol, felt(0.35, 320), at, 1.0, [-0.3, 0.3, 0.0][e['k']]); stereo_add(fol, tick(0.2), at + 0.02)
    elif ty == 'pale': stereo_add(fol, shimmer(1.1, 0.3), at); stereo_add(fol, whoosh(0.9, 400, 6000, 0.22), at)

room_tone()
finish(silence=(T['freeze'], T['thaw']))
