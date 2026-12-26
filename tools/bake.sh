#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if [ ! -x .work/bake ] || [ bake.cpp -nt .work/bake ];then bash tools/compile.sh;fi
mkdir -p public/gi
# a carriage may be called by its name; what is worked out for it is kept under its number
set -- $(node --input-type=module -e 'import {carriage} from "./src/carriages.js";console.log(process.argv.slice(1).map(a=>carriage(a)?.number??a).join(" "))' "$@")
# The platform and the waiting car are lit by the clouds as they look on screen.
rest=()
for id in "$@";do
  if [ "$id" = 0 ] || [ "$id" = 11 ];then node tools/platform-bake.mjs "$id";else rest+=("$id");fi
done
set -- ${rest[@]+"${rest[@]}"}
if [ $# = 0 ];then exit 0;fi
for id in "$@"; do
  if [[ "$id" = 4 && ( ! -e public/gi/balls.bin || src/pitPhysics.js -nt public/gi/balls.bin || src/padLayout.js -nt public/gi/balls.bin || src/gait.js -nt public/gi/balls.bin || src/chute.js -nt public/gi/balls.bin || tools/settle.mjs -nt public/gi/balls.bin ) ]]; then
    node tools/settle.mjs
  fi
done
node tools/export.mjs "$@"
for id in "$@";do
  geom=()
  if [ -n "$STONE" ];then mv ".work/$id.bin.stone" "public/gi/$id-stone.bin";fi
  mv ".work/$id.bin" "public/gi/$id.bin"
done
