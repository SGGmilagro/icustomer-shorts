# Examples: two finished Shorts

Each folder has the brief's story as built: `TREATMENT.md` (structures, arc, shots, cue map, type plan, production notes),
`timeline.js`, `film.js`, `mix.py`, `tts_lines.json`, `cues.json`, the approval `storyboard.jpg` and a small `cover-small.jpg`.

| folder | product | hook | idea |
|---|---|---|---|
| `not-every-visitor/` | iReveal | "Not every visitor is human." | ghost visitors leave no trace in analytics → freeze → a light reveal turns the dashboard into iReveal → three rows light on "people, companies and AI" |
| `rented-growth/` | Growth Brain | "Your budget trains their model." | two coin streams pour into a locked "Their model" box → freeze → box switches off, coins gather into one ID → the loop Understand · Decide · Activate · Prove runs |

These were made before the shared pieces moved into the template's `brand.js` and `mixkit.py`, so each `film.js` and `mix.py`
carries its own copy of the headline, watermark, hand-off and mixing code. The scene code (coins, box, ghosts, light reveal,
rows, loop, pills) is the part worth reusing: copy a function into your `film.js`, keep the template's imports, and adapt.
They import `subs.js`, `engine.js` and `./timeline.js` the same way the template does.
