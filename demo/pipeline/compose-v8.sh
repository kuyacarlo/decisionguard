#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/kaoru/projects/codegeist-2026/projects/decisionguard"
TMP="$ROOT/demo/pipeline/_tmp"
OUT_DIR="$ROOT/demo/video"
OUT="$OUT_DIR/decisionguard-demo-v8.mp4"
mkdir -p "$OUT_DIR"

P1="$TMP/part1-v8-zoom.webm"
P2="$TMP/part2-mobl58-clean.webm"
END="$TMP/endcard-v8.mp4"

# Ensure silent, 1920x1080, 30fps, H.264 yuv420p, 1.0x real-time, single-pass concat
ffmpeg -y -v error \
  -i "$P1" \
  -i "$P2" \
  -i "$END" \
  -filter_complex "\
    [0:v]split=5[v1][v2][v3][v4][v5]; \
    [v1]trim=start=29.5:end=37.6,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s1]; \
    [v2]trim=start=37.6:end=44.5,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s2]; \
    [v3]trim=start=44.5:end=47.5,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s3]; \
    [v4]trim=start=59.5:end=62.0,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s4]; \
    [v5]trim=start=74.0:end=82.0,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s5]; \
    [1:v]trim=start=22.0:end=26.3,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s6]; \
    [2:v]trim=start=0.0:end=2.5,setpts=PTS-STARTPTS,fps=30,scale=1920:1080,setsar=1,format=yuv420p[s7]; \
    [s1][s2][s3][s4][s5][s6][s7]concat=n=7:v=1:a=0[v]" \
  -map "[v]" \
  -an \
  -c:v libx264 \
  -preset medium \
  -crf 18 \
  -pix_fmt yuv420p \
  -movflags +faststart \
  "$OUT"

echo "BUILT: $OUT"
ls -lh "$OUT"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate -of default=nw=1 "$OUT"
