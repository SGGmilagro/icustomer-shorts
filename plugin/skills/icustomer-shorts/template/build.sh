#!/bin/sh
# build.sh: one command rebuilds the Short.
# voice (if lines changed) → speech check → timeline → subtitles → events → reading check → mix → render story
# → join the supplied outro → master to −14 LUFS → .srt → cover → QA.
#   sh build.sh                 full build
#   sh build.sh stills 0 3 6.2  only render stills at those times (fast look while you work)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
NAME=${NAME:-$(basename "$HERE")}
LIB=${LIB:-$(cat "$HOME/.icustomer-shorts/lib-path" 2>/dev/null || echo "$HOME/.icustomer-shorts/lemo-opuscar")}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "✗ Lemo-Opuscar library not found at $LIB: run the skill's scripts/setup.sh"; exit 1; }
command -v ffmpeg >/dev/null || { echo "✗ ffmpeg not found (macOS: brew install ffmpeg)"; exit 1; }
PY="$LIB/.venv/bin/python"
OUTRO="$HERE/assets/outro.mp4"
cd "$LIB"
if [ "$1" = stills ]; then shift; node core/render/still.mjs "$HERE" "$@" --size 1080x1920 --out "$HERE/stills"; exit 0; fi
mkdir -p "$HERE/out"
if [ ! -f "$HERE/voices/dur.json" ] || [ "$HERE/tts_lines.json" -nt "$HERE/voices/dur.json" ]; then
  rm -rf "$HERE/voices"; "$PY" core/tts/tts.py "$HERE/tts_lines.json" "$HERE/voices"
fi
"$PY" core/tts/asr_check.py "$HERE/tts_lines.json" "$HERE/voices" --lang en
node "$HERE/tools/dump_timeline.mjs"
[ -f "$HERE/cues.json" ] || "$PY" "$HERE/tools/make_cues.py"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/readcheck.mjs "$HERE" --size 1080x1920
(cd "$HERE" && "$PY" mix.py)
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 30 --workers 4 --out "$HERE/out/story.mp4"
# story (476 frames, full-range from the renderer → converted to TV range) + the supplied outro (124 frames, pixels untouched)
ffmpeg -v error -y -i "$HERE/out/story.mp4" -i "$OUTRO" -filter_complex \
  "[0:v]fps=30,scale=in_range=full:out_range=tv,format=yuv420p,setsar=1[a];[1:v]fps=30,format=yuv420p,setsar=1[b];[a][b]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30 "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 30 0
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_en.srt"
node core/render/still.mjs "$HERE" 0 --size 1080x1920 --q cover=1 --prefix cover_ --out "$HERE/out"
ffmpeg -v error -y -i "$HERE/out/cover_0.jpg" -q:v 2 "$HERE/cover.jpg"
"$PY" "$HERE/tools/qa.py" "$HERE/$NAME.mp4"
echo "done: $HERE/$NAME.mp4"
