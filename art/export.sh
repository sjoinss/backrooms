#!/bin/bash
# 모든 장면을 1× PNG로 내보내기 → ../assets/scenes/<name>.png
S="C:/Users/daumIs/Downloads/test/backrooms/.claude/skills/pixelcore"
export CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe" PX_PORT=8125
cd "$(dirname "$0")" && node gen-briefs.mjs >/dev/null && cd scenes
for f in plans/*.json; do n=$(basename $f .json)
  node $S/scripts/shot.mjs "index.html?plan=plans/$n.json&forms=1" --gpu vulkan --t 0 --strict --out ../../assets/scenes/$n.png --scale 1 2>&1 | grep -E "ERROR|[1-9] (console|exception|failed|GL)" ; done
ls ../../assets/scenes | wc -l
cd ../.. && node -e "const l=require('./art/scenes/scene-list.json');require('fs').writeFileSync('js/data/scenes.js','// art/export.sh 가 만든 장면 목록 (assets/scenes/<이름>.png)\nwindow.BR = window.BR || {};\nwindow.BR.SCENE_SET = new Set('+JSON.stringify(l)+');\n')"
