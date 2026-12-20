#include <cstdint>
#include <cstddef>
#include <cstdio>
#include "viture_camera_provider.h"
int main() {
    std::printf("XRCameraFrame size %zu align %zu\n", sizeof(XRCameraFrame), alignof(XRCameraFrame));
#define FIELD(member) std::printf(#member " %zu\n",offsetof(XRCameraFrame,member))
    FIELD(data);
    FIELD(size);
    FIELD(width);
    FIELD(height);
    FIELD(format);
    FIELD(timestamp);
    FIELD(sequence);
}
