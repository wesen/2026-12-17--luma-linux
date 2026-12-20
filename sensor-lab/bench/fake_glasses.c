/* A stand-in for libglasses.so that behaves like a Luma Ultra on a desk.
 *
 * It is a real C library, so the lab reaches it through the same bindings as the
 * vendor's. When the vendor headers are present they are included here, and any
 * signature that disagrees with them fails to compile.
 *
 * Behavior measured on the real glasses: 1000 Hz motion sensor, 25 Hz pose and
 * tracking cameras, no display sync without a picture, unstable at first,
 * and pose reads that wait while brightness or volume changes.
 *
 * FAKE_PICTURES=<file> is a run of JPEGs for the camera to play in a loop.
 * FAKE_CRASH=<function> aborts inside that call. FAKE_HANG=<function> never returns.
 */
#define _GNU_SOURCE
#include <math.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>
#if __has_include("viture_glasses_provider.h")
#include "viture_glasses_provider.h"
#include "viture_device.h"
#include "viture_device_carina.h"
#include "viture_camera_provider.h"
#include "viture_protocol_public.h"
#include "viture_stat_reporter.h"
#else
typedef void *XRDeviceProviderHandle;
typedef void *XRCameraProviderHandle;
typedef void (*GlassStateCallback)(int, int);
typedef void (*LogHook)(int, const char *, const char *);
typedef void (*XRPoseCallback)(float *, double);
typedef void (*XRVSyncCallback)(double);
typedef void (*XRImuCallback)(float *, double);
typedef void (*XRCameraCallback)(char *, char *, char *, char *, double, int, int);
typedef void (*VitureImuRawCallback)(float *, uint64_t, uint64_t);
typedef void (*VitureImuPoseCallback)(float *, uint64_t);
typedef enum { XR_CAMERA_FORMAT_MJPEG = 0 } XRCameraFormat;
typedef struct {
    uint8_t *data;
    uint32_t size, width, height;
    XRCameraFormat format;
    uint64_t timestamp;
    uint32_t sequence;
} XRCameraFrame;
typedef void (*XRCameraFrameCallback)(const XRCameraFrame *, void *);
#endif
#define API __attribute__((visibility("default")))
#define UNSUPPORTED (-4)
#define ULTRA 0x1104
#define PI 3.14159265358979

static struct {
    int live, ready, six, brightness, volume, duty, mode, manual;
    float film;
    double since, home[3], yaw;
    atomic_int running;
    pthread_t thread;
    GlassStateCallback state;
    XRPoseCallback pose;
    XRVSyncCallback vsync;
    XRImuCallback imu;
    XRCameraCallback stereo;
} g = {.six = 1, .brightness = 5, .volume = 4, .duty = 42, .mode = 0x31};
static LogHook hook;
static pthread_mutex_t bus = PTHREAD_MUTEX_INITIALIZER;   /* slow settings hold up pose reads */
static int level = 1;

static double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}
static void say(int at, const char *text) {
    if (at <= level && hook) hook(at, "libglasses", text);
}
static void enter(const char *name) {
    const char *crash = getenv("FAKE_CRASH"), *hang = getenv("FAKE_HANG");
    char line[160];
    if (crash && !strcmp(crash, name)) abort();
    while (hang && !strcmp(hang, name)) sleep(1);
    snprintf(line, sizeof line, "%s", name);
    say(3, line);
}
#define ENTER enter(__func__)
#define NEED(h) do { ENTER; if (!(h)) return -1; if (!g.live) return -11; } while (0)
#define TALK(h) do { NEED(h); if (!g.ready) return -2; usleep(2500); } while (0)

/* Slow drifting gaze with a brisk look to the side every seven seconds. */
static void angles(double t, double *yaw, double *pitch, double *roll) {
    double glance = exp(-pow(fmod(t, 7.0) - 3.2, 2) * 5.0);
    *yaw = .30 * sin(2 * PI * t / 13) + .75 * glance * (fmod(t, 14.0) < 7 ? 1 : -1);
    *pitch = .10 * sin(2 * PI * t / 7.3) - .12 * glance;
    *roll = .05 * sin(2 * PI * t / 5.1);
}
static void place(double t, double *p) {
    p[0] = .05 * sin(2 * PI * t / 6.1);
    p[1] = .02 * sin(2 * PI * t / 4.3);
    p[2] = .04 * sin(2 * PI * t / 9.7);
}
static void pose_at(double t, float *out) {
    double y, p, r, at[3];
    angles(t, &y, &p, &r);
    place(t, at);
    for (int i = 0; i < 3; i++) at[i] -= g.home[i];
    double c = cos(-g.yaw), s = sin(-g.yaw);
    out[0] = g.six ? c * at[0] + s * at[2] : 0;
    out[1] = g.six ? at[1] : 0;
    out[2] = g.six ? -s * at[0] + c * at[2] : 0;
    y -= g.yaw;
    double cy = cos(y / 2), sy = sin(y / 2), cp = cos(p / 2), sp = sin(p / 2), cr = cos(r / 2), sr = sin(r / 2);
    out[3] = cy * cp * cr + sy * sp * sr;
    out[4] = cy * sp * cr + sy * cp * sr;
    out[5] = sy * cp * cr - cy * sp * sr;
    out[6] = cy * cp * sr - sy * sp * cr;
}
static void *feeds(void *unused) {
    static char left[640 * 480], right[640 * 480];
    double next = now();
    (void)unused;
    for (long n = 0; g.running; n++) {
        double t = now() - g.since, a[3], b[3], h = .002;
        angles(t - h, &a[0], &a[1], &a[2]);
        angles(t + h, &b[0], &b[1], &b[2]);
        double noise = .02 * ((double)rand() / RAND_MAX - .5);
        float v[6] = {(float)(noise + .6 * (b[0] - a[0]) / (2 * h)), (float)(9.81 + noise), (float)noise,
                      (float)((b[1] - a[1]) / (2 * h) + noise), (float)((b[0] - a[0]) / (2 * h) + noise),
                      (float)((b[2] - a[2]) / (2 * h) + noise)};
        if (g.imu) g.imu(v, now());
        if (n % 40 == 0) {
            float p[7];
            pose_at(t, p);
            if (g.pose) g.pose(p, now());
            if (g.stereo) g.stereo(left, right, left, right, now() - .025, 640, 480);
        }
        next += .001;
        double wait = next - now();
        if (wait > 0) usleep((useconds_t)(wait * 1e6));
        else if (wait < -.1) next = now();
    }
    return NULL;
}
static void changed(int id, int value) { if (g.state) g.state(id, value); }

API const char *GetVersionString(void) { return "2.4.3-fake"; }
API XRDeviceProviderHandle xr_device_provider_create(int pid) {
    ENTER;
    if (pid != ULTRA) return NULL;
    g.live = 1;
    return &g;
}
API int xr_device_provider_set_dof_type_carina(XRDeviceProviderHandle h, int six) { NEED(h); if (g.ready) return -10; g.six = six; return 0; }
API int xr_device_provider_initialize(XRDeviceProviderHandle h, const char *c, const char *d) {
    NEED(h); (void)c; (void)d; g.ready = 1; say(2, "fake provider ready"); return 0;
}
API int xr_device_provider_start(XRDeviceProviderHandle h) {
    NEED(h);
    if (!g.ready || g.running) return -10;
    printf("[FAKE] stream open\n"); fflush(stdout);
    g.since = now(); g.running = 1;
    return pthread_create(&g.thread, NULL, feeds, NULL) ? -99 : 0;
}
API int xr_device_provider_stop(XRDeviceProviderHandle h) {
    NEED(h);
    if (!g.running) return -10;
    g.running = 0;
    pthread_join(g.thread, NULL);
    return 0;
}
API int xr_device_provider_shutdown(XRDeviceProviderHandle h) { NEED(h); g.ready = 0; return 0; }
API void xr_device_provider_destroy(XRDeviceProviderHandle h) { ENTER; if (h) g.live = 0; }
API int xr_device_provider_get_thread_id(XRDeviceProviderHandle h, int ids[4]) { NEED(h); ids[0] = getpid(); ids[1] = getpid() + 1; ids[2] = ids[3] = -1; return 0; }
API int xr_device_provider_register_state_callback(XRDeviceProviderHandle h, GlassStateCallback f) { NEED(h); if (!f) return -1; g.state = f; return 0; }
API int xr_device_provider_get_device_type(XRDeviceProviderHandle h) { NEED(h); return 2; }
API int xr_device_provider_is_product_id_valid(int pid) { ENTER; return pid == ULTRA; }
API int xr_device_provider_is_product_support_native_dof(int pid) { ENTER; (void)pid; return 0; }
API int xr_device_provider_is_product_support_imu_frequency(int pid, int mode, int rate) { ENTER; (void)pid; (void)mode; return rate < 5; }
API int xr_device_provider_get_market_name(int pid, char *name, int *length) {
    ENTER;
    *length = snprintf(name, *length, "%s", pid == ULTRA ? "Luma Ultra" : "");
    return 0;
}
API void xr_device_provider_set_log_level(int to) { level = to; }
API int xr_device_provider_get_log_level(void) { return level; }
API void xr_device_provider_set_log_hook(LogHook f) { hook = f; }

API int xr_device_provider_register_callbacks_carina(XRDeviceProviderHandle h, XRPoseCallback p, XRVSyncCallback v, XRImuCallback i, XRCameraCallback c) {
    NEED(h); g.pose = p; g.vsync = v; g.imu = i; g.stereo = c; return 0;
}
API int xr_device_provider_get_gl_pose_carina(XRDeviceProviderHandle h, float *pose, double ahead, int *status) {
    if (!h || !pose) return -1;
    if (!g.live) return -11;
    double t = now() - g.since;
    if (!g.running || t < .05) return -1;
    pthread_mutex_lock(&bus);
    pose_at(t + ahead, pose);
    pthread_mutex_unlock(&bus);
    if (status) *status = t < 1.5;
    return 0;
}
API int xr_device_provider_reset_origin_carina(XRDeviceProviderHandle h, float *q) {
    NEED(h);
    double c = cos(g.yaw), s = sin(g.yaw);
    g.home[0] += c * q[0] + s * q[2]; g.home[1] += q[1]; g.home[2] += -s * q[0] + c * q[2];
    g.yaw += atan2(2 * (q[3] * q[5] + q[4] * q[6]), 1 - 2 * (q[4] * q[4] + q[5] * q[5]));
    return 0;
}
API int xr_device_provider_reset_pose_carina(XRDeviceProviderHandle h) { TALK(h); usleep(300000); g.since = now(); g.yaw = g.home[0] = g.home[1] = g.home[2] = 0; return 0; }
API int xr_device_provider_set_auto_exposure_carina(XRDeviceProviderHandle h) { TALK(h); g.manual = 0; return 0; }
API int xr_device_provider_set_manual_exposure_carina(XRDeviceProviderHandle h, float ms, int gain) { TALK(h); (void)ms; (void)gain; g.manual = 1; return 0; }

API int xr_device_provider_get_value_max(XRDeviceProviderHandle h, int id, int *out) {
    static const int most[] = {8, 8, 1};
    NEED(h);
    if (id < 0 || id > 2 || !out) return -1;
    *out = most[id];
    return 0;
}
#define LEVEL(name, field, id, most, ms) \
    API int xr_device_provider_get_##name(XRDeviceProviderHandle h) { TALK(h); return g.field; } \
    API int xr_device_provider_set_##name(XRDeviceProviderHandle h, int to) { \
        TALK(h); if (to < 0 || to > most) return -1; \
        pthread_mutex_lock(&bus); usleep(ms * 1000); pthread_mutex_unlock(&bus); g.field = to; if (id >= 0) changed(id, to); return 0; }
LEVEL(brightness_level, brightness, 0, 8, 100)
LEVEL(volume_level, volume, 1, 8, 100)
LEVEL(duty_cycle, duty, -1, 100, 20)
API int xr_device_provider_get_film_mode(XRDeviceProviderHandle h, float *v) { TALK(h); if (!v) return -1; *v = g.film; return 0; }
API int xr_device_provider_set_film_mode(XRDeviceProviderHandle h, float v) { TALK(h); if (v < 0 || v > 1) return -1; g.film = v > 0; changed(3, v > 0); return 0; }
API int xr_device_provider_get_display_mode(XRDeviceProviderHandle h) { TALK(h); return g.mode; }
API int xr_device_provider_set_display_mode(XRDeviceProviderHandle h, int mode) {
    TALK(h);
    if (!((mode >= 0x31 && mode <= 0x35) || (mode >= 0x41 && mode <= 0x45))) return -1;
    g.mode = mode; changed(2, mode); return 0;
}
API int xr_device_provider_switch_dimension(XRDeviceProviderHandle h, int three) { TALK(h); g.mode = three ? 0x32 : 0x31; changed(2, g.mode); return 0; }
API int xr_device_provider_get_glasses_version(XRDeviceProviderHandle h, char *text, int *length) { TALK(h); *length = snprintf(text, *length, "fake-01.0.7"); return 0; }
API int xr_device_provider_get_sn_hash(XRDeviceProviderHandle h, uint8_t *out) { TALK(h); memset(out, 0xFA, 32); return 0; }

API int xr_device_provider_set_default_display_mode(XRDeviceProviderHandle h, int m) { NEED(h); (void)m; return UNSUPPORTED; }
API int xr_device_provider_set_display_mode_button_enabled(XRDeviceProviderHandle h, int on) { NEED(h); (void)on; return UNSUPPORTED; }
API int xr_device_provider_get_wear_status(XRDeviceProviderHandle h, uint8_t *worn) { NEED(h); (void)worn; return UNSUPPORTED; }
API int xr_device_provider_register_imu_raw_callback(XRDeviceProviderHandle h, VitureImuRawCallback f) { NEED(h); (void)f; return 0; }
API int xr_device_provider_register_imu_pose_callback(XRDeviceProviderHandle h, VitureImuPoseCallback f) { NEED(h); (void)f; return 0; }
API int xr_device_provider_open_imu(XRDeviceProviderHandle h, uint8_t mode, uint8_t rate) { NEED(h); (void)mode; (void)rate; return 0; }
API int xr_device_provider_close_imu(XRDeviceProviderHandle h, uint8_t mode) { NEED(h); (void)mode; return 0; }
#define NATIVE_GET(name) API int xr_device_provider_native_##name(XRDeviceProviderHandle h) { NEED(h); return UNSUPPORTED; }
#define NATIVE_SET(name) API int xr_device_provider_native_##name(XRDeviceProviderHandle h, int v) { NEED(h); (void)v; return UNSUPPORTED; }
NATIVE_GET(get_mode) NATIVE_SET(set_mode) NATIVE_GET(get_dof) NATIVE_SET(set_dof) NATIVE_GET(recenter_dof)
NATIVE_GET(get_display_mode) NATIVE_SET(set_display_mode) NATIVE_GET(get_side_mode) NATIVE_SET(set_side_mode)
NATIVE_SET(switch_dimension) NATIVE_GET(get_display_distance) NATIVE_SET(set_display_distance)
NATIVE_GET(get_display_size) NATIVE_SET(set_display_size)

API int xr_camera_provider_get_camera_vid(int pid) { ENTER; return pid == ULTRA ? 0x0C45 : 0; }
API int xr_camera_provider_get_camera_pid(int pid) { ENTER; return pid == ULTRA ? 0x636B : 0; }
API int xr_camera_provider_is_valid_camera(int vid, int pid) { ENTER; return vid == 0x0C45 && pid == 0x636B; }

static struct {
    int open;
    atomic_int running;
    pthread_t thread;
    XRCameraFrameCallback f;
    void *user;
} cam;
/* Plays the JPEGs. The buffer is wiped after each callback, so a reader that
 * kept the pointer instead of copying the picture is caught at once. */
static void *pictures(void *unused) {
    FILE *file = fopen(getenv("FAKE_PICTURES"), "rb");
    (void)unused;
    if (!file) return NULL;
    fseek(file, 0, SEEK_END);
    long total = ftell(file), at = 0;
    uint8_t *all = malloc(total), *lent = malloc(total);
    rewind(file);
    total = (long)fread(all, 1, total, file);
    fclose(file);
    double next = now();
    for (uint32_t n = 0; cam.running && total > 4; n++) {
        long end = at + 2;
        while (end + 1 < total && !(all[end] == 0xFF && all[end + 1] == 0xD9)) end++;
        end += 2;
        memcpy(lent, all + at, end - at);
        XRCameraFrame frame = {.data = lent, .size = (uint32_t)(end - at), .width = 1920, .height = 1080, .sequence = n};
        cam.f(&frame, cam.user);
        memset(lent, 0, end - at);
        at = end + 1 < total ? end : 0;
        next += 1 / 30.;
        double wait = next - now();
        if (wait > 0) usleep((useconds_t)(wait * 1e6));
    }
    free(all);
    free(lent);
    return NULL;
}
API XRCameraProviderHandle xr_camera_provider_create(int vid, int pid) {
    ENTER;
    if (vid != 0x0C45 || pid != 0x636B || !getenv("FAKE_PICTURES") || access(getenv("FAKE_PICTURES"), R_OK)) return NULL;
    cam.open = 1;
    return &cam;
}
API int xr_camera_provider_start(XRCameraProviderHandle h, XRCameraFrameCallback f, void *user) {
    ENTER;
    if (!h || !f) return -1;
    if (cam.running) return -10;
    cam.f = f; cam.user = user; cam.running = 1;
    return pthread_create(&cam.thread, NULL, pictures, NULL) ? -99 : 0;
}
API int xr_camera_provider_stop(XRCameraProviderHandle h) {
    ENTER;
    if (!h) return -1;
    if (!cam.running) return -10;
    cam.running = 0;
    pthread_join(cam.thread, NULL);
    return 0;
}
API int xr_camera_provider_is_streaming(XRCameraProviderHandle h) { ENTER; return h && cam.running; }
API void xr_camera_provider_destroy(XRCameraProviderHandle h) { ENTER; if (h && cam.running) xr_camera_provider_stop(h); cam.open = 0; }
