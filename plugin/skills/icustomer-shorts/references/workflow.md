# Production workflow in detail

`$LIB` is the Lemo-Opuscar library (path in `~/.icustomer-shorts/lib-path`). `<P>` is the Short's project folder.

## Project files
| file | what it is | change it? |
|---|---|---|
| `timeline.js` | every time: beats `T`, voice starts `VO`, BPM; story = 476 frames | yes, the single source of truth |
| `film.js` | the scenes, `renderFilm(g, t)`, `renderCover`, `TEXTS(t)`, `buildEvents()` | yes |
| `tts_lines.json` | voice lines: `id`, `text`, `voice`, `speed`, optional `asr` (expected transcript), `show` (on-screen spelling) | yes |
| `mix.py` | score + foley for this Short | yes |
| `storyboard.json` | panels for the approval sheet | yes |
| `cues.json` | subtitles: `[{t0, t1, text}]`, drafted by `tools/make_cues.py` | review, edit if needed |
| `TREATMENT.md` | structures, arc, shots, cue map, type plan | yes |
| `brand.js` | headlines, watermark, stage, camera, hand-off, safe zone | rarely |
| `subs.js` | burned-in subtitle box | rarely |
| `mixkit.py` | instruments, voice placement, ducking, silence, limiter | rarely |
| `engine.js` | dark keynote drawing helpers (MIT, from Lemo-Opuscar) | no |
| `main.js`, `index.html` | page contract for the renderer | no |
| `build.sh`, `tools/*` | build, cue drafting, QA | no |

## Commands
| what | command |
|---|---|
| full build | `sh <P>/build.sh` |
| stills while working | `sh <P>/build.sh stills 0 2.5 6.2 9 12 15.3` → `<P>/stills/t_<time>.jpg` |
| voice only | `cd "$LIB" && .venv/bin/python core/tts/tts.py <P>/tts_lines.json <P>/voices` |
| speech check | `cd "$LIB" && .venv/bin/python core/tts/asr_check.py <P>/tts_lines.json <P>/voices --lang en` |
| timeline → json | `node <P>/tools/dump_timeline.mjs` |
| reading check | `cd "$LIB" && node core/render/readcheck.mjs <P> --size 1080x1920` |
| mix only | `cd <P> && "$LIB/.venv/bin/python" mix.py` (needs `events.json`: `cd "$LIB" && node core/render/events.mjs <P> --size 1080x1920`) |
| storyboard | `cd <P> && "$LIB/.venv/bin/python" storyboard.py` |
| draft subtitles | `"$LIB/.venv/bin/python" <P>/tools/make_cues.py` |
| QA | `"$LIB/.venv/bin/python" <P>/tools/qa.py <P>/<name>.mp4` |

When `tts_lines.json` is newer than `voices/dur.json`, `build.sh` makes the voice again. To keep the old voice, don't touch the file.

## Page contract (what the renderer reads)
`main.js` sets:
- `window.DUR` (story seconds)
- `window.render(t)`, which must be deterministic: the same `t` always gives the same frame, with no `Math.random()`. Use `hash()` from the engine.
- `window.EV` (sound events)
- `window.TEXTS(t)` (text boxes for readcheck)
- `window.READY`

The renderer runs 4 workers on separate frames, so draw from `t` only and never from state carried over between frames.

## Timing method
1. **Beats first, from the treatment:**
   - hook up at 0
   - headline 2 at ~3.1–3.4 s
   - freeze at ~6 s
   - product headline right after the turn
   - payoff steps through ~12 s
   - light sweep 14.9 → 15.7 s
2. **Voice:**
   - Generate it, read `voices/dur.json`, and place each line in `VO`.
   - Leave ≥ 0.05 s between lines.
   - Line 2 must finish before the freeze, since the freeze is silent.
   - Line 3 usually starts with the product headline.
3. **Snap visual hits to words:** `T.x = VO.l3 + onset`, with the onset from `voices/words.json` (`[word, start, end]` per line). Example from Rented Growth:
   - steps = 7.20 + [3.28, 3.56, 4.00, 4.72], for "every", "result", "teaches", "next".
   - Write the arithmetic in a comment next to the value, so the next person can redo it.
4. **Headline swaps:** headline k ends 0.1 s before the next begins (`t1 = next.t0 - 0.1`); it squashes out over its last 0.16 s.
5. **Last voice line** over the outro at 17.95 s.
6. **Re-check:** run `readcheck` after any change to text or times.

## Subtitles
- **Drafting:** `make_cues.py` makes one cue per voice line. When a line runs > 3.3 s or > 44 characters, it splits it once at a `,` `:` `;` that has 3+ words on each side, timed at that word's onset.
- **What a cue should be:**
  - a phrase that reads well alone
  - up to 2 lines in the box
  - no single orphan word on the second line (`subs.js` balances the two lines)
- **Editing:** edit `cues.json` by hand when the draft splits badly. Keep `t1` of one cue ≥ 0.05 s before the next `t0`.
- **Spelling:** if the TTS text uses a respelling ("Eye-Reveal"), put the real spelling in `show`; the cues use it.
- **On screen vs `.srt`:** cues after the story end are not drawn (outro), but they stay in `subtitles_en.srt`.

## Sound recipe (both examples)
- **The problem:** a marimba figure in eighth notes with a low pulse each bar, plus the problem's own foley (coin clinks, airy ghosts), panned wide and detuned.
- **The freeze:** everything stops; `finish(silence=(T.freeze, T.thaw))` zeroes every bus.
- **The turn:** a low note plus a chord or pad that holds to the end; a thump or switch-off as the first sound.
- **The payoff:** one in-key note per step or row (one family, centred), sometimes a loop that adds a voice each lap.
- **The hand-off:** glockenspiel rising in sixteenth notes with the light sweep, a shimmer and a whoosh.
- **The outro:** a soft vibraphone note at story end, and a final note at story + 2.05 s with the CTA.

## Delivery report checklist
- duration (20.000 s), frames (600), loudness (≈ −14 LUFS), true peak (≤ −1 dBFS)
- reading check: all OK
- what the visuals lock to in the voice
- the QA sheet and safe-zone sheet looked at; anything near the edges called out (e.g. a headline ending close to x 990)
- known, intentional items (the outro's 2-frame left strip)
- files: `<name>.mp4`, `cover.jpg`, `subtitles_en.srt`
