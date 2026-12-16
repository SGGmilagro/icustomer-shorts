---
name: icustomer-shorts
description: >-
  Make a 20-second vertical YouTube Short (1080x1920, 30 fps) for iCustomer or one of its products (iReveal, Growth Brain, and others) in the house dark-keynote style. The Short is drawn entirely in code, with an English voiceover, an original score, burned-in subtitles, the brand watermark, the supplied outro and a cover image, and it goes through a storyboard approval step before production. Use this whenever someone on the team asks for an iCustomer Short, Reel, TikTok, vertical promo, social clip or explainer video, or pastes a story/hook/voice script for one ("STORY 4: …", "Hook: …", "Voice: …"), even if they don't say "skill" or "Short". Also use it to revise, re-cut, re-voice or add subtitles to a Short made this way.
---

# iCustomer Shorts

You are directing and producing a 20-second Short: about 16 s of story drawn in code, then the supplied 4 s iCustomer outro, unchanged. Voice and music keep playing over the outro. Every Short made with this skill shares one look, one structure and one set of delivery checks, so a series of them reads as one campaign.

Two finished Shorts are in `examples/` (story, treatment, timeline, film code, score, storyboard, cover). Look at them before designing a new one: they show the level of finish expected, and much of their code can be reused.

- `examples/not-every-visitor/`: "Not every visitor is human." (iReveal). Ghost visitors, a freeze, a light reveal, three rows: People, Companies, AI.
- `examples/rented-growth/`: "Your budget trains their model." (Growth Brain). Coin streams into a locked box, a freeze, coins gather into one ID, then a four-step loop.

## What the person gives you, and what you must not invent

A brief usually has a **hook**, a **voice script**, a **visual idea**, sometimes **on-screen lines**, and the **product name**. Treat the script as approved copy:
- Use only claims that appear in the brief: no statistics, customer names, features or promises it doesn't contain. A headline may shorten or split a voice line ("You pay for the learning. / You keep none of it."), but it must not add meaning.
- The default voice line over the outro is "Start free today.", because it matches the outro's own "Start Free Today" text. If the brief doesn't include it, propose it on the storyboard and let them decide.
- If the brief is missing something you can't sensibly choose yourself, such as the product name or which line is the hook, ask once, briefly. Decide everything else yourself and list your choices on the storyboard.

## The workflow

### 0. Setup (once per machine)

```bash
sh "<skill dir>/scripts/setup.sh"
```

This checks for git, Node 20+, ffmpeg and Python 3.11–3.13. It installs none of them; it tells the person what to install. It then downloads the Lemo-Opuscar render library, pinned to the version this skill was tested on, into `~/.icustomer-shorts/lemo-opuscar`, and installs its packages: headless Chromium, a Python environment, the Kokoro voice and the Whisper speech check. The first run takes a few minutes. Start it in the background straight away and work on the treatment while it runs. Its last line is `LIB=<path>`; every build script finds the library through `~/.icustomer-shorts/lib-path`, so you don't need to pass it.

### 1. Treatment

Create the project, then write `TREATMENT.md` inside it:

```bash
sh "<skill dir>/scripts/new_short.sh" <short-name> [parent folder]
```

The project goes in the current folder by default. Its name (lowercase, hyphens) becomes the video's file name.

Before writing, read `references/spec.md` for the brand and delivery rules. For the style's full vocabulary, read `$LIB/styles/dark-keynote/STYLE.md`: near-black stage, hairline grid, one accent colour, snap and overshoot easing, light reveals, the freeze with digital silence, UI that expands and collapses instead of fading.

`TREATMENT.md` holds:
- **Three candidate structures**, each one sentence.
- **The one you chose and why.** The examples' pattern works well: show the problem in motion, freeze it in silence, turn it into the product's answer, then hold on the payoff.
- **The arc in beats**, with times.
- **A shot list.**
- **A cue map:** BPM, key, and what makes each sound.
- **A type plan:** every on-screen text with its size and how long it stays.

### 2. Voice first, then timing

The voice decides the timing, so record it before you animate:
1. Write `tts_lines.json`, one line per voice line: `id`, `text`, `voice` (`am_michael` is the house narrator), `speed` (0.95–1.15).
2. Run `sh build.sh` once. It generates the voice and transcribes it back, and stops if any word differs.
3. If the transcript differs only by spelling, add an `asr` field with the spelling it hears. Product names are the usual cause: "iCustomer" comes back as "i-customer" and "iReveal" as "I reveal".
4. If the voice mispronounces a word, respell `text` ("Eye-Reveal") and put the on-screen spelling in `show`, which the subtitles use.
5. Read the durations in `voices/dur.json` and the word onsets in `voices/words.json`.
6. Fit the story to 476 frames (15.87 s). Each line must finish before the next beat that needs silence, such as the freeze. If a line runs long, raise its `speed` a little or move the beat; don't crowd the reading time.
7. Put every time in `timeline.js`: beats in `T`, line starts in `VO`. Snap key visual hits to spoken words, using the line's start plus that word's onset. Example: a row lights on the word "people".

`references/workflow.md` has the timing details and the full command list.

### 3. Picture

Write the scenes in `film.js`. The template is a small working Short (dots freeze, then snap into rows). It already uses the shared pieces in `brand.js`: headlines, watermark, stage, camera and the light-sweep hand-off onto the outro. Replace its scenes with yours and keep the render order and exports.

Check your work as stills while you go: `sh build.sh stills 0 3 6.2 9 12 15.3`, then look at the images in `stills/`. Look at every still you render. Overlapping text, objects in the button rail and empty frames only show up when you look.

### 4. Storyboard, then wait for approval

Render a still for each shot plus the cover. Fill in `storyboard.json`, then run `"$LIB/.venv/bin/python" storyboard.py` and send the person `storyboard.jpg`. In your message:
- summarise the arc in a few lines
- list the on-screen text in order
- name every choice they should confirm, such as a proposed outro line, a headline that splits a voice line, or a problem colour

**Do not produce the final video until they approve.** The storyboard is where a wrong idea costs minutes instead of an hour.

### 5. Produce

1. Write `mix.py`. The template shows the pattern; `mixkit.py` handles the voice, ducking, freeze silence and limiter. Give the problem and the product two different sound families: the problem scattered (detuned, panned wide), the product one family (in key, centred). Make the first sound after the freeze the turn. Land a final note on the outro's CTA, at about story end + 2.05 s.
2. Run `sh build.sh`. It runs, in order:
   - voice check
   - timeline
   - subtitle draft (`cues.json` from `tools/make_cues.py`, only when missing)
   - reading-time check
   - mix
   - render
   - join with the outro
   - master to −14 LUFS
   - `.srt`
   - cover
   - QA

   Read `cues.json` once. Each cue should be a phrase that reads well alone, and a single cue never more than 2 lines. Edit it if not, delete `out/`, and rebuild.
3. QA (`tools/qa.py`, run by `build.sh`) prints PASS/FAIL for:
   - size
   - 600 frames / 20.0 s
   - no black frames
   - loudness and peak
   - freeze silence
   - a seamless join into the outro

   Then look at `out/qa_sheet.jpg` and `out/qa_safe.jpg` yourself: all text inside the green box and nothing essential in the red rail.
4. Fix anything that fails or looks wrong before you deliver. `references/pitfalls.md` lists the problems hit so far and their fixes. Read it if something looks off.

### 6. Deliver

Send the files and give a short report:
- `<name>.mp4`
- `cover.jpg`
- `subtitles_en.srt`, for YouTube's caption upload. The subtitles are also burned into the video.

The report covers:
- duration and loudness
- what the timing locks to (which words light which visuals)
- the QA results
- anything left as it is on purpose, such as the outro's own 2-frame strip at its left edge

Copy the files elsewhere, for example to the Desktop, only if asked.

## Fixed requirements

These are the client's spec; `references/spec.md` has the reasons and details.
- **Format:** 1080x1920, 30 fps, exactly 20.0 s: 476 story frames plus the 124-frame outro, used unchanged.
- **Frame 0:** the hook is already on screen. No logo intro, no fade-in from black.
- **Safe zone:** essential text inside x 90–990, y 220–1440, and nothing essential right of x 880 below y 1000, where the button rail is. The background fills the whole frame.
- **Type:** Inter. Headlines at least 56 px (the house size is 76 px). Body text and labels at least 40 px; subtitles are 44 px. One thing to read at a time. Text never sits on busy motion.
- **Colour:** one accent, brand blue `#2966BC`, with `#6E9FE6` for blue text on dark. A second colour only for the problem, and only while the problem exists.
- **Sound:** English voiceover, original score, burned-in subtitles of every spoken word in the story. Works with the sound off.
- **Watermark:** the white iCustomer lockup, top left, at 60% opacity.
- **Ending:** a light sweep that lands exactly on the outro's first frame (`brand.js` → `handoff`).
- **Cover:** also export a 1080x1920 cover image: the hook over the most telling picture, with no subtitles.
