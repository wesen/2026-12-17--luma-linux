#!/bin/sh
# Builds the programs, and gets scenes ready: ./build.sh gorge basin
set -eu
cd "$(dirname "$0")"
root=.deps/root/usr
lib=/usr/lib/$(uname -m)-linux-gnu/libvulkan.so.1
{ test trace -nt trace.cpp && test trace -nt world.hpp; } || g++ -O2 -std=c++20 -Wall -I$root/include trace.cpp "$lib" -o trace
{ test live -nt live.cpp && test live -nt world.hpp && test live -nt walk.hpp && test live -nt stream.hpp; } || g++ -O2 -std=c++20 -I$root/include -I$root/include/$(uname -m)-linux-gnu -isystem .deps/ngx live.cpp .deps/ngx/libnvsdk_ngx.a "$lib" "${lib%/*}/libjpeg.so.8" -ldl -lpthread -o live
{ test glasses -nt glasses.cpp && test glasses -nt world.hpp && test glasses -nt walk.hpp && test glasses -nt stream.hpp && test glasses -nt living.hpp; } || g++ -O2 -std=c++20 -I$root/include -isystem .deps/ngx glasses.cpp .deps/ngx/libnvsdk_ngx.a "$lib" $root/lib/$(uname -m)-linux-gnu/libglfw.so.3 -Wl,-rpath,'$ORIGIN'/$root/lib/$(uname -m)-linux-gnu -ldl -lpthread -o glasses
test warp.spv -nt warp.comp || "$root"/bin/glslangValidator --target-env vulkan1.3 -V warp.comp -o warp.spv > /dev/null
test develop -nt develop.cpp || g++ -O3 -std=c++20 -Wall develop.cpp -lpthread -o develop
# All scenes use the same two programs. A scene has its own numbers. Both are only made again when something in them has changed.
old() { for f in "$@"; do test "$made" -nt "$f" || return 0; done; return 1; }
stage="shader.mjs ../worlds/lib/stage.js ../worlds/luma/valley.js"; mkdir -p gen
for p in trace live; do made=gen/$p.spv; if old light.glsl $p.comp $stage; then new=1; fi; done
if [ "${new:-}" ]; then node shader.mjs; for p in trace live; do "$root"/bin/glslangValidator --target-env vulkan1.3 -V gen/$p.comp -o gen/$p.spv > gen/$p.txt || { grep -E "ERROR" gen/$p.txt | head -20; rm -f gen/$p.spv; exit 1; }; done; fi
for scene in "$@"; do made=scenes/$scene/numbers.bin; if old $stage "scenes/$scene/scene.json"; then node shader.mjs "$scene"; fi; done
