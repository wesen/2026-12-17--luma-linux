#!/bin/sh
# Fetches what the path tracer needs into .deps/, without root and without installing anything: Vulkan headers, a shader compiler,
# and Chrome for ARM64, which hands over the geometry of the world. Needs Ubuntu, g++ and Node.
set -eu
cd "$(dirname "$0")"
mkdir -p .deps/debs
cd .deps/debs
test -n "$(ls libvulkan-dev*.deb 2>/dev/null)" || apt-get download libvulkan-dev
test -n "$(ls glslang-tools*.deb 2>/dev/null)" || apt-get download glslang-tools
test -n "$(ls libjpeg-turbo8-dev*.deb 2>/dev/null)" || apt-get download libjpeg-turbo8-dev
for p in libglfw3 libglfw3-dev; do test -n "$(ls ${p}_*.deb 2>/dev/null)" || apt-get download $p; done
test -s chrome.deb || curl -fsSL -o chrome.deb "https://dl.google.com/linux/direct/google-chrome-stable_current_$(dpkg --print-architecture).deb"
for deb in *.deb; do dpkg-deb -x "$deb" ../root; done
# DLSS Ray Reconstruction for ARM64, from NVIDIA. Its licence does not allow to pass it on, so it is fetched here and never committed.
mkdir -p ../ngx; cd ../ngx; ngx=https://raw.githubusercontent.com/NVIDIA/DLSS/main so=libnvidia-ngx-dlssd.so.310.9.16
for h in nvsdk_ngx nvsdk_ngx_defs nvsdk_ngx_defs_dlssd nvsdk_ngx_defs_vk nvsdk_ngx_helpers nvsdk_ngx_helpers_dlssd nvsdk_ngx_helpers_dlssd_vk nvsdk_ngx_helpers_vk nvsdk_ngx_params nvsdk_ngx_params_dlssd nvsdk_ngx_vk; do test -s $h.h || curl -fsSLO "$ngx/include/$h.h"; done
test -s libnvsdk_ngx.a || curl -fsSLO "$ngx/lib/Linux_aarch64/libnvsdk_ngx.a"
test -s $so || curl -fsSLO "$ngx/lib/Linux_aarch64/rel/$so"
# The library of the glasses for ARM64. It belongs to VITURE and is only fetched, like DLSS. This is the copy that XRLinuxDriver ships.
mkdir -p ../viture; cd ../viture; from=https://raw.githubusercontent.com/wheaney/XRLinuxDriver/dd0d592130b7fb8bc0923d2df6238e0c6a8b419b/lib/aarch64/viture
for l in libglasses.so libcarina_vio.so; do test -s $l || curl -fsSLO "$from/$l"; done
for l in calib3d core features2d flann highgui imgcodecs imgproc video videoio; do test -s libopencv_$l.so.406 || curl -fsSLO "$from/libopencv_$l.so.406"; done
cd ../../../worlds
test -d node_modules || npx --yes pnpm@10 install --frozen-lockfile
test -s web/build/world.js || node build.mjs
