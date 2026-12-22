#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/kaoru/projects/codegeist-2026/projects/decisionguard"
TMP="$ROOT/demo/pipeline/_tmp"
OUT_DIR="$ROOT/demo/video"
OUT="$OUT_DIR/decisionguard-demo-v9.mp4"
mkdir -p "$OUT_DIR"

P1="$TMP/part1-v8-zoom.webm"
P2="$TMP/part2-v8-zoom.webm"
ROVO="$TMP/rovo-answer-v9.webm"
END="$TMP/endcard-v8.mp4"
WORK="/tmp/dg-compose-v9"
rm -rf "$WORK"; mkdir -p "$WORK"

ENC=(-an -c:v libx264 -pix_fmt yuv420p -r 30 -crf 18 -preset medium)

seg() { # name file ss t
  ffmpeg -y -v error -ss "$3" -t "$4" -i "$2" -vf "scale=1920:1080,fps=30,format=yuv420p" "${ENC[@]}" "$WORK/$1.mp4"
}

seg 01-cold-flag   "$P1"   11.9  8.2   # MOBL-59 cold open + Decision Ledger flag
seg 02-approve     "$P1"   20.2  5.8   # Approve click -> Review task created: MOBL-71
seg 03-ask-agent   "$P1"   25.8  3.0   # Ask the agent -> Opening
seg 04-drawer      "$P1"   28.1  2.5   # Rovo drawer opens
seg 05-rovo-answer "$ROVO" 28.5  8.0   # Decision Archaeologist cited answer (complete)
seg 06-clean       "$P2"   13.2  3.8   # MOBL-58 green Supports
seg 07-endcard     "$END"   0    2.5   # logo endcard

cat > "$WORK/concat.txt" <<'EOF'
file '01-cold-flag.mp4'
file '02-approve.mp4'
file '03-ask-agent.mp4'
file '04-drawer.mp4'
file '05-rovo-answer.mp4'
file '06-clean.mp4'
file '07-endcard.mp4'
EOF

ffmpeg -y -v error -f concat -safe 0 -i "$WORK/concat.txt" -c copy -movflags +faststart "$OUT"
echo "BUILT: $OUT"
ls -lh "$OUT"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate -of default=nw=1 "$OUT"
