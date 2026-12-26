#!/bin/bash
# Embree accelerates ray queries only. All light transport is in bake.cpp.
set -eu
cd "$(dirname "$0")/.."
mkdir -p .work
BLENDER_LIB="/Applications/Blender.app/Contents/Resources/lib"
flags=()
if [ -e "$BLENDER_LIB/libembree4.dylib" ] && [ -z "${EMBREE_ROOT:-}" ]; then
  inc=.work/include/embree4
  mkdir -p "$inc"
  tag=https://raw.githubusercontent.com/RenderKit/embree/v4.4.1
  for header in rtcore rtcore_common rtcore_device rtcore_buffer rtcore_ray rtcore_geometry rtcore_scene rtcore_builder rtcore_quaternion; do
    [ -s "$inc/$header.h" ] || curl -fLsS --retry 3 "$tag/include/embree4/$header.h" -o "$inc/$header.h"
  done
  [ -s "$inc/rtcore_config.h.in" ] || curl -fLsS --retry 3 "$tag/kernels/rtcore_config.h.in" -o "$inc/rtcore_config.h.in"
  sed -e 's/@EMBREE_VERSION_MAJOR@/4/g;s/@EMBREE_VERSION_MINOR@/4/g;s/@EMBREE_VERSION_PATCH@/1/g;s/@EMBREE_VERSION_NUMBER@/40401/g;s/@EMBREE_VERSION_NOTE@//g' \
      -e 's/@EMBREE_MAX_INSTANCE_LEVEL_COUNT@/1/g;s/^#cmakedefine EMBREE_GEOMETRY_INSTANCE_ARRAY/#define EMBREE_GEOMETRY_INSTANCE_ARRAY/;s/^#cmakedefine01 \(.*\)/#define \1 0/;/^#cmakedefine/d' "$inc/rtcore_config.h.in" > "$inc/rtcore_config.h"
  flags=(-I.work/include "-L$BLENDER_LIB" "-Wl,-rpath,$BLENDER_LIB")
elif [ -n "${EMBREE_ROOT:-}" ]; then
  flags=("-I$EMBREE_ROOT/include" "-L$EMBREE_ROOT/lib" "-Wl,-rpath,$EMBREE_ROOT/lib")
fi
source_file=bake.cpp
output=.work/bake
if [ "${1:-}" = contact ];then
  source_file=tools/bedroom-contact.cpp
  output=.work/bedroom-contact
fi
"${CXX:-c++}" -std=c++17 -O3 -ffp-contract=fast -pthread "${flags[@]}" "$source_file" -lembree4 -o "$output"
