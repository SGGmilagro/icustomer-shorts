#!/bin/sh
# setup.sh: get everything an iCustomer Short needs, once per machine. Safe to run again (it only does what's missing).
#   1. checks system tools (git, Node 20+, ffmpeg, Python 3.11–3.13 or uv) and says what to install; it installs none of them
#   2. downloads the Lemo-Opuscar render library, pinned to the version this skill was built and tested on
#   3. installs its packages: headless Chromium, Python venv, Kokoro voice + speech check (a few minutes, ~1 GB the first time)
# Last line printed: LIB=<path>.  Use another folder: LIB=/path/to/lemo-opuscar sh setup.sh (an existing clone works too).
set -e
REPO=https://github.com/lemomo-ai/lemo-opuscar.git
PIN=439b98af08b04400f8fd8a8dd19cd773c0c96532
HOME_DIR=$HOME/.icustomer-shorts
LIB=${LIB:-$(cat "$HOME_DIR/lib-path" 2>/dev/null || echo "$HOME_DIR/lemo-opuscar")}
mkdir -p "$HOME_DIR"

missing=""
command -v git >/dev/null || missing="$missing\n  git (macOS: xcode-select --install)"
if command -v node >/dev/null; then
  [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || missing="$missing\n  Node 20 or newer (found $(node -v); macOS: brew install node)"
else missing="$missing\n  Node 20+ (macOS: brew install node)"; fi
command -v ffmpeg >/dev/null || missing="$missing\n  ffmpeg (macOS: brew install ffmpeg)"
py_ok=""
command -v uv >/dev/null && py_ok=1
for c in python3.12 python3.13 python3.11 python3; do "$c" -c 'import sys; sys.exit(not ((3,11) <= sys.version_info[:2] < (3,14)))' 2>/dev/null && py_ok=1 && break; done
[ -n "$py_ok" ] || missing="$missing\n  Python 3.11, 3.12 or 3.13, or uv (macOS: brew install python@3.12)"
if [ -n "$missing" ]; then printf "✗ install these first, then run setup.sh again:$missing\n"; exit 1; fi

is_lib() { [ -f "$1/AGENTS.md" ] && [ -d "$1/core/render" ]; }
if ! is_lib "$LIB"; then
  [ -e "$LIB" ] && [ -n "$(ls -A "$LIB" 2>/dev/null)" ] && { echo "✗ $LIB exists but is not the Lemo-Opuscar library; set LIB to another folder"; exit 1; }
  echo "↓ downloading the Lemo-Opuscar library ($PIN, guides + tools, no demo films) into $LIB"
  mkdir -p "$LIB"; git -C "$LIB" init --quiet; git -C "$LIB" remote add origin "$REPO"
  (cd "$LIB" && MSYS_NO_PATHCONV=1 git sparse-checkout set --no-cone '/*' '!/styles/*/demo/' '!/styleboard/' '!/docs/' '!/styles/*/poster.jpg')
  git -C "$LIB" fetch --quiet --depth 1 --filter=blob:none origin "$PIN" || { rm -rf "$LIB"; echo "✗ download failed (offline?)"; exit 1; }
  git -C "$LIB" checkout --quiet FETCH_HEAD
fi
LIB=$(cd "$LIB" && pwd -P)
echo "$LIB" > "$HOME_DIR/lib-path"
# the library's own installer: Node packages, headless Chromium, Python venv, voice tier (Kokoro TTS + faster-whisper) and the English voice model
LEMO_OPUSCAR_HOME="$LIB" sh "$LIB/plugin/skills/lemo-opuscar/scripts/setup.sh" deps voice
"$LIB/.venv/bin/python" -c 'import kokoro_onnx, faster_whisper, numpy, scipy, soundfile, PIL' && echo "✓ ready"
echo "LIB=$LIB"
