#!/usr/bin/env python3
"""Switches the glasses to a display mode, draws nothing, and writes down what happens to their USB connection, their display and the head pose.
   ./01-mode-watch.py [mode, for example 0x42] [seconds] [library folder]"""
import ctypes, glob, os, sys, time
mode = int(sys.argv[1], 0) if len(sys.argv) > 1 else 0x42
seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 15
here = os.path.dirname(os.path.abspath(__file__))
lib_dir = sys.argv[3] if len(sys.argv) > 3 else os.path.join(here, *[".."] * 6, "pathtraced", ".deps", "viture")
start = time.monotonic()
def say(*what): print(f"WATCH {time.strftime('%H:%M:%S')} +{time.monotonic() - start:5.2f}", *what, flush=True)
def read(path):
    try:
        with open(path) as f: return f.read().strip()
    except OSError: return ""
def usb(): return sorted((read(d + "/idProduct"), read(d + "/devnum")) for d in glob.glob("/sys/bus/usb/devices/*") if read(d + "/idVendor") == "35ca")
def display():
    for c in glob.glob("/sys/class/drm/card*-*"):
        if "eDP" not in c and read(c + "/status") == "connected": return os.path.basename(c), read(c + "/modes").split("\n")[0], read(c + "/enabled")
    return None
ctypes.CDLL(lib_dir + "/libcarina_vio.so", mode=ctypes.RTLD_GLOBAL); L = ctypes.CDLL(lib_dir + "/libglasses.so"); P = ctypes.c_void_p; I = ctypes.c_int
L.xr_device_provider_create.restype = P
for name, args in {"set_dof_type_carina": [P, I], "initialize": [P, P, P], "start": [P], "stop": [P], "shutdown": [P], "destroy": [P], "set_display_mode": [P, I], "get_display_mode": [P], "get_gl_pose_carina": [P, ctypes.POINTER(ctypes.c_float), ctypes.c_double, ctypes.POINTER(I)]}.items(): getattr(L, "xr_device_provider_" + name).argtypes = args
last = [usb(), display()]; say("before:", *last)
g = P(L.xr_device_provider_create(0x1104)); say("dof", L.xr_device_provider_set_dof_type_carina(g, 1), "initialize", L.xr_device_provider_initialize(g, None, None), "start", L.xr_device_provider_start(g))
was = L.xr_device_provider_get_display_mode(g); say("mode was", hex(was)); say("set mode", hex(mode), "->", L.xr_device_provider_set_display_mode(g, mode))
pose, status, begun, told = (ctypes.c_float * 7)(), I(0), time.monotonic(), 0
while time.monotonic() - begun < seconds:
    now = [usb(), display()]
    if now != last: say("changed:", *now); last = now
    if time.monotonic() - told > 2: told = time.monotonic(); rc = L.xr_device_provider_get_gl_pose_carina(g, pose, .016, ctypes.byref(status)); say("pose", rc, "status", status.value, "at", [round(x, 3) for x in pose[:3]], "wxyz", [round(x, 3) for x in pose[3:]])
    time.sleep(.1)
say("mode is", hex(L.xr_device_provider_get_display_mode(g)), "back to", hex(was), "->", L.xr_device_provider_set_display_mode(g, was) if was > 0 else "nothing")
time.sleep(1); L.xr_device_provider_stop(g); L.xr_device_provider_shutdown(g); L.xr_device_provider_destroy(g); say("after:", usb(), display())
