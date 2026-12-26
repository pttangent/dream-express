#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
id="${1:-10}"
node tools/export.mjs "$id"
if [[ "$id" = 4 ]];then
  node tools/mesh-reference.mjs "$id"
fi
if [[ "$id" = 4 && $# -lt 2 ]];then
  output="docs/kidcore/cycles.png"
else
  output="${2:-.work/cycles-$id.png}"
fi
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" --background --factory-startup --python-exit-code 1 --python tools/cycles_reference.py -- ".work/$id.json" "$output" "${SPP:-128}" "${W:-1280}"
