#!/bin/bash
# 사용: ./render.sh <정규식> [접두] → scenes/shots/<접두><name>.png (×3 미리보기)
S="C:/Users/daumIs/Downloads/test/backrooms/.claude/skills/pixelcore"
export CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe" PX_PORT=8125
cd "$(dirname "$0")" && node gen-briefs.mjs "$1" >/dev/null && cd scenes
for f in plans/*.json; do n=$(basename $f .json); [[ "$n" =~ $1 ]] || continue
  node $S/scripts/shot.mjs "index.html?plan=plans/$n.json&forms=1" --gpu vulkan --out shots/${2:-t_}$n.png --scale ${3:-3} 2>&1 | grep -v "^shot: 0 console" | grep -v "OK 1 file" ; done
