#!/bin/sh
# Builds the programs, and the shader for one scene: ./build.sh bloom
set -eu
cd "$(dirname "$0")"
root=.deps/root/usr
lib=/usr/lib/$(uname -m)-linux-gnu/libvulkan.so.1
{ test trace -nt trace.cpp && test trace -nt world.hpp; } || g++ -O2 -std=c++20 -Wall -I$root/include trace.cpp "$lib" -o trace
{ test live -nt live.cpp && test live -nt world.hpp && test live -nt walk.hpp; } || g++ -O2 -std=c++20 -I$root/include -I$root/include/$(uname -m)-linux-gnu -isystem .deps/ngx live.cpp .deps/ngx/libnvsdk_ngx.a "$lib" "${lib%/*}/libjpeg.so.8" -ldl -lpthread -o live
{ test glasses -nt glasses.cpp && test glasses -nt world.hpp && test glasses -nt walk.hpp; } || g++ -O2 -std=c++20 -I$root/include -isystem .deps/ngx glasses.cpp .deps/ngx/libnvsdk_ngx.a "$lib" $root/lib/$(uname -m)-linux-gnu/libglfw.so.3 -Wl,-rpath,'$ORIGIN'/$root/lib/$(uname -m)-linux-gnu -ldl -lpthread -o glasses
test warp.spv -nt warp.comp || "$root"/bin/glslangValidator --target-env vulkan1.3 -V warp.comp -o warp.spv > /dev/null
test develop -nt develop.cpp || g++ -O3 -std=c++20 -Wall develop.cpp -lpthread -o develop
# The program of a scene is only made again when something in it has changed.
new=; for f in light.glsl live.comp trace.comp shader.mjs ../worlds/lib/stage.js ../worlds/luma/valley.js "scenes/$1/scene.json"; do for p in trace live; do test "scenes/$1/$p.spv" -nt "$f" || new=1; done; done; [ "$new" ] || exit 0
node shader.mjs "$1"
for p in trace live; do
  "$root"/bin/glslangValidator --target-env vulkan1.3 -V "scenes/$1/$p.comp" -o "scenes/$1/$p.spv" > "scenes/$1/$p.txt" || { grep -E "ERROR" "scenes/$1/$p.txt" | head -20; exit 1; }
done
