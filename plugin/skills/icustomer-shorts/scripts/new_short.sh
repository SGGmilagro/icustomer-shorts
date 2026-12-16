#!/bin/sh
# new_short.sh <name> [parent folder]: start a Short project from the template, with brand assets, outro and fonts in place.
# <name>: lowercase letters, digits and hyphens (it becomes the video's file name). Parent defaults to the current folder.
set -e
K=$(cd "$(dirname "$0")/.." && pwd)
NAME=$1; PARENT=${2:-$(pwd)}
echo "$NAME" | grep -Eq '^[a-z0-9][a-z0-9-]*$' || { echo "usage: sh new_short.sh <name> [parent folder]   (name: lowercase, digits, hyphens)"; exit 1; }
P="$PARENT/$NAME"
[ -e "$P" ] && { echo "✗ $P already exists"; exit 1; }
mkdir -p "$P/assets" "$P/fonts"
cp -R "$K/template/." "$P/"
cp "$K"/assets/brand/*.svg "$P/assets/"
cp "$K/assets/outro/outro.mp4" "$K/assets/outro/outro-handoff.png" "$K/assets/outro/outro-final-frame.png" "$P/assets/"
cp "$K"/assets/fonts/* "$P/fonts/"
printf 'out/\nstills/\nvoices/\nevents.json\ntimeline.json\n*.mp4\n!assets/outro.mp4\n' > "$P/.gitignore"
echo "✓ $P"
