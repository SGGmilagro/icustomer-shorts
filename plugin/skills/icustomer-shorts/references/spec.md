# iCustomer Shorts: brand and delivery spec

The client's requirements, the reasons behind them, and the values the template already uses.

## Format and length
- 1080x1920, 30 fps, H.264, AAC stereo, exactly **20.0 s = 600 frames**.
- **Story:** 476 frames (15.867 s), drawn in code.
- **Outro:** the supplied `assets/outro.mp4`, 124 frames (4.133 s). Use it unchanged: no re-timing, no overlays, no subtitles on top.
- **Over the outro:** voice and music keep going. The outro's "Start Free Today" text appears about 2.0–2.8 s into it. Land the last voice line ("Start free today.", at story + 2.08 s = 17.95 s) and a final music note (story + 2.05 s) with it.
- The outro's first 2 frames carry a strip of other footage at the left edge (x 0–88), gone by frame 3. It's part of the supplied file, so leave it and mention it in the delivery report. The hand-off image `assets/outro-handoff.png` is the outro's frame 0 with that strip cleaned, so the sweep lands on a clean frame.

## Opening
- **Frame 0 already shows the hook.** People scroll past an empty or fading first frame, so there's no logo intro, no fade from black, and no build-up before the first words. The first headline has `t0: 0` and is drawn fully formed; the voice starts at about 0.25 s.

## Safe zone (YouTube Shorts UI)
- **Essential text:** inside **x 90–990, y 220–1440**.
- **Button rail:** nothing essential **right of x 880 below y 1000**.
- **Background:** fills the whole frame, edge to edge.
- `assets/safe-zones-1080x1920.png` in the skill is the client's template. `tools/qa.py` draws the zone on frames in `out/qa_safe.jpg`.
- Watermark at (90, 128), 210 px wide: above the safe zone by design, as in every Short so far.

## Type
- **Font:** Inter (variable, SIL OFL) for everything; JetBrains Mono only for code, URLs and data labels.
- **Headlines:**
  - 76 px, weight 600, tracking −2%, line height 88.
  - Top-left aligned at x 100, first baseline at y 384 (`HEADLINE` in `brand.js`).
  - The client minimum is 56 px.
  - Short lines broken by sense, at most two lines.
- **Labels inside the picture** (box labels, step pills, row names): at least 40 px, usually 44–52 px, weight 600.
- **Subtitles:** 44 px, weight 500, in a dark rounded box at the bottom of the safe zone (box bottom y 1438, x 100–880, clear of the rail). Up to 2 lines.
- **One thing to read at a time.** The headline swaps when its message changes; subtitles carry the exact spoken words. Don't put a headline swap and a dense label reveal on the same beat.
- **Reading time:**
  - `readcheck` fails the build if any text (from `TEXTS(t)`) is on screen for less time than it needs. That's roughly 0.9 s plus 0.09 s per character.
  - Fix it by giving the text more time or using fewer words, not by shrinking it.

## Colour
- **Stage:** near-black gradient (`#0A0B0F` → `#151822`), hairline grid, soft blue glow at top right, vignette.
- **Accent:** iCustomer blue **`#2966BC`**, the only accent. For blue text and thin lines on near-black, use the lifted tint **`#6E9FE6`**, because `#2966BC` is too dark to read at small sizes.
- **Text:** `#F2F4F8` ink, `#9AA1B2` secondary (e.g. "by iCustomer"), `#6A7080` muted.
- **Problem colour** (optional): one warm colour for what's wrong, e.g. gold `#D9A84E` for spent budget. It exists only while the problem does, and turns blue or disappears at the turn. The colour change *is* the story.

## Motion (dark keynote)
- **Easing:** fast in, settle with a small overshoot (`back`); exits squash rather than fade.
- **UI:** expands from its own anchor (a row opens from its icon); it doesn't appear out of nothing.
- **The turn:** a freeze. Everything stops mid-motion, with digital silence for about 0.3 s. The first sound after it is the turn.
- **Reveals:** light sweeps, not crossfades.
- **Camera:** a slow push in during the problem, a slight extra push on the freeze, then a pull back to the wide payoff. The camera centre sits around y 1070, low enough that the subtitles never cover the picture.

## Sound
- **Voice:**
  - Kokoro `am_michael`: confident, plain, English.
  - Placed from `VO` in `timeline.js`, high-passed and lightly compressed.
- **Music:**
  - Original, synthesised in numpy (`mixkit.py`: marimba, vibraphone, glockenspiel, pad, pulse), so there are no licensing questions.
  - 100 BPM, one pentatonic key per Short.
  - The music builds toward the payoff and resolves on the outro CTA.
- **Two sound families:**
  - Problem: scattered, detuned, panned wide.
  - Product: in key, centred, one family.
- **Ducking:** music −8 dB and foley −4 dB under the voice; music sits about 8 dB under the voice overall.
- **Freeze:** digital zero on every bus.
- **Master:** two-pass loudnorm to **−14 LUFS** integrated, true peak ≤ **−1 dBFS** (YouTube's reference).

## Captions and subtitles
- **Sound off:** the film must work muted.
  - The headlines carry the story.
  - Burned-in subtitles carry every spoken word of the story part.
  - The outro has no subtitles, because its own text says the CTA.
- **`subtitles_en.srt`:** also delivered, with all lines including the outro's, for YouTube's caption upload.

## Brand assets (in `assets/`)
| file | use |
|---|---|
| `icustomer-lockup-white.svg` | watermark on dark (90, 128, width 210, 60% opacity; 75% on the cover) |
| `icustomer-lockup-primary.svg` | lockup on light backgrounds |
| `icustomer-mark-blue.svg`, `icustomer-mark-white.svg` | the mark alone, e.g. as a product icon in a UI card |
| `outro.mp4` | the supplied outro, joined unchanged |
| `outro-handoff.png` | the outro's first frame (left strip cleaned): the hand-off target |
| `outro-final-frame.png` | the outro's last frame, for the storyboard panel |

## Cover
- 1080x1920 JPEG: the hook headline over the most telling picture of the problem, at 75% watermark, with no subtitles. `renderCover` in `film.js` picks the moment; `build.sh` exports `cover.jpg`.

## Claims
- Only what the brief says. Product names are spelled exactly as the brief does (iCustomer, iReveal, Growth Brain).
- On-screen text may shorten or split the voice line but never adds meaning.
