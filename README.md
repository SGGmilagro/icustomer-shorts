# iCustomer Shorts: a Claude Code skill

Ask Claude for an iCustomer Short and get a finished 20-second vertical video in the house style:
- a storyboard for approval first
- then the production: English voiceover, original music, burned-in subtitles, the iCustomer watermark, the official outro and a cover image
- all checked against the Shorts spec: safe zone, type sizes, −14 LUFS, exactly 600 frames

```text
Make an iCustomer Short.
STORY 4: <title>
Hook: "<the first line on screen>"
Visual: <the idea, in a sentence or two>
Voice: "<the voiceover script>"
```

Claude writes a treatment, records the voice, builds the scenes and sends you a storyboard. Once you approve it, it produces the video, `cover.jpg` and `subtitles_en.srt`.

**New to this?** Read the 8-page hands-on guide first: [guide/iCustomer-Shorts-Guide.pdf](guide/iCustomer-Shorts-Guide.pdf). It covers setup, the brief, the shape of every Short, voice and timing, the storyboard, production checks and delivery. Its source is `guide/guide.html`.

**Tip: Make sure to use Opus 5.5 on high (Fable works better)

## Install

**As a plugin** (recommended; updates with `claude plugin update`):

```sh
claude plugin marketplace add SGGmilagro/icustomer-shorts
claude plugin install icustomer-shorts@icustomer
```

**Or copy the skill folder** into your personal skills:

```sh
git clone https://github.com/SGGmilagro/icustomer-shorts.git
cp -R icustomer-shorts/plugin/skills/icustomer-shorts ~/.claude/skills/
```

**What you need on the machine:**
- macOS or Linux
- git
- Node 20+
- ffmpeg
- Python 3.11–3.13

On macOS: `brew install node ffmpeg python@3.12`.

The first time you ask for a Short, the skill runs `scripts/setup.sh`. It downloads the open-source render library ([Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), pinned version) into `~/.icustomer-shorts/` and installs a headless browser, the voice model and the speech checker: about 1 GB, a few minutes, once. You can run it yourself beforehand:

```sh
sh ~/.claude/skills/icustomer-shorts/scripts/setup.sh
```

## What's inside

```
plugin/skills/icustomer-shorts/
  SKILL.md               the workflow Claude follows
  references/            spec.md (brand + delivery rules), workflow.md (commands, timing), pitfalls.md (known problems and fixes)
  template/              a working Short project: brand.js, subs.js, mixkit.py, build.sh, QA, storyboard
  scripts/               setup.sh (one-time install), new_short.sh (start a project)
  assets/                logos, the official outro, the hand-off frame, safe-zone template, fonts
  examples/              the first two Shorts: "Not every visitor is human" and "Your budget trains their model"
```

To try the pipeline without Claude:

```sh
sh plugin/skills/icustomer-shorts/scripts/new_short.sh test-short ~/Desktop
sh ~/Desktop/test-short/build.sh
```

## Changing the house style

- **Brand values** (colours, safe zone, headline size, watermark, hand-off): `template/brand.js`, plus the matching lines in `references/spec.md`.
- **Outro:** replace `assets/outro/outro.mp4` and regenerate `outro-handoff.png` and `outro-final-frame.png` from its first and last frames. If its length changes, update `OUTRO_FRAMES` in `template/timeline.js`.

Third-party notices: [NOTICE.md](NOTICE.md). The logos and outro are iCustomer brand material: use them for iCustomer work only.
