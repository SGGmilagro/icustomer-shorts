# Pitfalls hit so far, and their fixes

Each of these happened while making the first two Shorts. Check this list when something looks or sounds off.

## Picture
- **Two headlines overlap during a swap.** The old one must leave before the new one arrives. `makeHeadlines` squashes the old headline over its last 0.16 s, and the next headline's `t0` should be at least 0.1 s after the previous `t1`.
- **Moving things cross the headline or subtitles.** Particles, flights and trails must keep out of the headline band (y ≈ 300–520) and the subtitle band (y ≈ 1300–1440). Route flights sideways into their targets rather than up through the title.
- **Decorations overlap the labels they decorate** (e.g. sparkles over row text). Keep effects inside their own row's band and open rows from their icon.
- **A trail or glow doesn't show.** `E.mix()` returns `rgb(...)`, which `rgba()` can't parse. For colours you pass to `rgba()` or `trail()`, use hex constants and switch between them (`u < 0.45 ? GOLD : BLUE`).
- **A gather reads as a single dot.** When many things converge on one point, add a core that grows with the fraction that has arrived, so the gathering reads before the result locks in.
- **The composition sits too high** once subtitles take the bottom. Keep the camera centre around y 1070 and the main object's centre between y 900 and 1100. The first Short needed its card lifted 100 px and less zoom when subtitles were added.
- **The hand-off looks foggy grey.** A plain crossfade to white reads as a fade. Sweep with a 36 px soft edge and a bright band just ahead of it (`handoff()` in `brand.js`), and land on `outro-handoff.png`.
- **The logo jumps at the join.** The sweep must land on the outro's own first frame, which is what `outro-handoff.png` is, not a redrawn logo.
- **The cover has two headlines.** Render the cover at a time when only the hook is up, or pass a fixed headline time as `renderCover` does.
- **A text near the edge.** "Growth Brain by iCustomer" at 76 px ends about 7 px inside x 990. Measure long one-line headlines; drop to a two-line break or a smaller weight before going below 56 px.

## Voice and timing
- **A line runs past the freeze.** The freeze must be silent, so the line has to end first. Raise `speed` (up to ~1.15 sounds natural), start the line earlier, or move the freeze later.
- **The speech check fails on homophones.** The transcriber writes what it hears: "AI assistants" comes back as "AI assistance", "iReveal" as "I reveal", "iCustomer" as "i-customer". When the audio is right, set `asr` to the transcript's spelling.
- **Product names mispronounced.** Respell in `text` ("Eye-Reveal") and put the real spelling in `show` for the subtitles.
- **Visual hits drift from the words** after re-voicing. Snapped times must be recomputed from the new `words.json`; that's why each snapped value carries its arithmetic in a comment.

## Build and encode
- **`-vsync` is unrecognised** in ffmpeg 7+. Use `-fps_mode passthrough`.
- **A slight colour shift at the join.** The renderer's story.mp4 is full range (yuvj420p); the outro is TV range. `build.sh` converts with `scale=in_range=full:out_range=tv` before the concat, so keep that filter.
- **No `ffmpeg`/`ffprobe`.** Install with Homebrew (`brew install ffmpeg`); `setup.sh` reports it.
- **Subtitles vanish in stills.** `main.js` loads `cues.json` if it exists. Before the first full build there's none, so stills show no subtitles until `make_cues.py` has run.
- **Wrong loudness after changing the mix.** `mux.sh` normalises in two passes to −14 LUFS. If QA reports a peak above −1 dBFS, lower transient foley (`thump`, `felt`) rather than the master.
