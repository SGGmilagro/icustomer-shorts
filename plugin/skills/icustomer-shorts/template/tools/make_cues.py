"""make_cues.py: draft cues.json (burned-in subtitles + .srt) from the voice timing.
Each voice line becomes one cue, split once at a , : ; (3+ words each side) when it runs longer than ~3.3 s or ~44
characters, timed from the word onsets in voices/words.json (only when the transcript has the same word count). Review the result: edit cues.json by hand if a split reads badly.
Run from anywhere with the library's python (build.sh runs it when cues.json is missing)."""
import os, json, re
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(D, 'timeline.json'))); VO = TL['VO']
lines = {l['id']: l for l in json.load(open(os.path.join(D, 'tts_lines.json')))}
words = json.load(open(os.path.join(D, 'voices', 'words.json')))
dur = json.load(open(os.path.join(D, 'voices', 'dur.json')))
cues = []
for lid, at in sorted(VO.items(), key=lambda kv: kv[1]):
    text = lines[lid].get('show') or lines[lid]['text']     # 'show' = how it should read on screen, if the TTS spelling differs
    toks, w, end = text.split(), words.get(lid, []), at + dur[lid] + 0.5
    split = None
    if (dur[lid] > 3.3 or len(text) > 44) and len(w) == len(toks):
        # one split, at a , : ; with at least 3 words each side, nearest the middle
        cands = [i + 1 for i, tk in enumerate(toks[:-1]) if tk[-1] in ',:;' and i + 1 >= 3 and len(toks) - i - 1 >= 3]
        if cands: split = min(cands, key=lambda i: abs(i - len(toks) / 2))
    if split:
        s2 = at + w[split][1]
        cues.append({'t0': round(at, 2), 't1': round(s2 - 0.05, 2), 'text': ' '.join(toks[:split])})
        cues.append({'t0': round(s2, 2), 't1': round(end, 2), 'text': ' '.join(toks[split:])})
    else:
        cues.append({'t0': round(at, 2), 't1': round(end, 2), 'text': text})
for a, b in zip(cues, cues[1:]):                                 # never overlap the next cue
    a['t1'] = round(min(a['t1'], b['t0'] - 0.05), 2)
json.dump(cues, open(os.path.join(D, 'cues.json'), 'w'), indent=1)
for c in cues: print(f"{c['t0']:6.2f}–{c['t1']:6.2f}  {c['text']}")
