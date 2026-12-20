"""Every libglasses function, described once.

The bindings, the controls in the page and the coverage list all come from this
table. Signatures are spelled with short tokens, in C argument order:

  h handle        p product ID      i f b d  int, float, uint8, double from the user
  z null string   T text buffer + length     H 32-byte hash    I4 four thread IDs
  F* B* I*  one output value        P pose output    S pose status    P0 current pose
  @name     a callback that the worker keeps alive
  c camera handle   u user data for a callback, always null
"""
from dataclasses import asdict, dataclass

D = "xr_device_provider_"
C = "xr_camera_provider_"
R = "xr_stat_reporter_"

RESULTS = {
    0: "success", -1: "invalid parameter", -2: "USB unavailable", -3: "USB transfer failed",
    -4: "not supported", -5: "no answer from the glasses", -6: "answer could not be read",
    -7: "rejected by the glasses", -8: "calibration failed", -9: "serial number unavailable",
    -10: "wrong state for this call", -11: "handle already destroyed", -99: "unknown error",
}

DISPLAY_MODES = {
    0x41: "2D 1920×1200, 60 Hz", 0x43: "2D 1920×1200, 90 Hz", 0x44: "2D 1920×1200, 120 Hz",
    0x42: "3D 3840×1200, 60 Hz", 0x45: "3D 3840×1200, 90 Hz",
    0x31: "2D 1920×1080, 60 Hz", 0x33: "2D 1920×1080, 90 Hz", 0x34: "2D 1920×1080, 120 Hz",
    0x32: "3D 3840×1080, 60 Hz", 0x35: "3D 3840×1080, 90 Hz",
}


@dataclass(frozen=True)
class Arg:
    name: str
    low: float = 0
    high: float = 1
    default: float = 0
    step: float = 1
    unit: str = ""
    choices: tuple = ()      # (value, label) pairs; shown instead of a slider
    max_from: str = ""       # setting whose maximum the glasses report at runtime
    whole: bool = True


@dataclass(frozen=True)
class Fn:
    name: str
    row: str
    does: str                # what happens, as a button label
    sig: str = "h"
    ret: str = "code"        # code, value, flag, text, handle or void
    args: tuple = ()
    setting: str = ""        # shared by a getter and its setter
    reads: str = ""          # getter to call after this setter
    eye: str = ""            # question only the wearer can answer
    note: str = ""
    how: str = "call"        # call, session, stream or never
    quiet: bool = False      # safe for "Run the quiet checks"
    picture: bool = False    # the desktop must follow before the result can be read back


ROWS = [
    # key, group, title, explanation
    ("identity", "Device", "Identity", "Which library, model and firmware you are talking to."),
    ("limits", "Device", "Limits", "What this model says it supports, and its highest settings."),
    ("volume", "Device", "Volume", "Speaker level in the temples."),
    ("events", "Device", "Button events", "The glasses report changes you make with their own buttons."),
    ("log", "Device", "Library log", "How much the library says about its own work."),
    ("session", "Device", "Session", "Opening and closing the connection. Start and Stop run these in order."),
    ("brightness", "Display", "Brightness", "How bright the picture is."),
    ("duty", "Display", "Duty cycle", "How long each pixel stays lit per refresh. Lower is dimmer, with less blur."),
    ("film", "Display", "Lens tint", "Darkens the lenses so the room fades behind the picture."),
    ("mode", "Display", "Display mode", "Picture size, refresh rate and 2D or 3D."),
    ("pose", "Tracking", "Head pose", "Where your head is and which way it faces, 120 times a second."),
    ("recenter", "Tracking", "Recenter", "Makes your current position and heading the new origin."),
    ("restart", "Tracking", "Restart tracking", "Rebuilds tracking from nothing. Use it when tracking is lost."),
    ("feeds", "Tracking", "Motion feeds", "Data the glasses push: motion sensor, tracking cameras, pose and display sync."),
    ("exposure", "Tracking", "Camera exposure", "Exposure of the two tracking cameras. Poor settings can lose tracking."),
    ("camera", "Cameras", "Color camera", "What the camera between the lenses sees. Nothing is saved, and it closes when you leave this page."),
    ("native", "Other models", "On-device tracking", "For the Beast. The Ultra should answer “not supported”."),
    ("imu", "Other models", "Older motion stream", "For the One, Pro and Luma. The Ultra should ignore these."),
    ("extras", "Other models", "Buttons and wear sensor", "For other Luma models. The Ultra should answer “not supported”."),
    ("reports", "Never called", "Usage reports", "These send your device details to VITURE’s servers, so the lab leaves them alone."),
]

_mode = Arg("mode", choices=tuple(DISPLAY_MODES.items()), default=0x41)
_PAUSES = "Head tracking freezes for about a tenth of a second while this changes."
_off_on = ((0, "Off"), (1, "On"))
_imu_mode = Arg("stream", choices=((0, "Raw"), (1, "Pose")))
_imu_rate = Arg("rate", choices=((0, "60 Hz"), (1, "90 Hz"), (2, "120 Hz"), (3, "240 Hz"), (4, "500 Hz"), (5, "1000 Hz")))


def _native(name, does, *args):
    return Fn(D + "native_" + name, "native", does, "h,i" if args else "h",
              "value" if name.startswith("get") else "code", args)


TABLE = [
    Fn("GetVersionString", "identity", "Read library version", "", "text", quiet=True),
    Fn(D + "is_product_id_valid", "identity", "Check product ID", "p", "flag", quiet=True),
    Fn(D + "get_market_name", "identity", "Read model name", "p,T", quiet=True),
    Fn(D + "get_device_type", "identity", "Read device family", "h", "value", quiet=True,
       note="2 is Carina, the family of the Luma Ultra."),
    Fn(D + "get_glasses_version", "identity", "Read firmware version", "h,T", quiet=True),
    Fn(D + "get_sn_hash", "identity", "Read serial number hash", "h,H", quiet=True,
       note="Identifies your pair, so only the first characters are shown and saved."),

    Fn(D + "is_product_support_native_dof", "limits", "Ask about on-device tracking", "p", "flag", quiet=True),
    Fn(D + "is_product_support_imu_frequency", "limits", "Ask about a motion stream", "p,i,i", "flag",
       (_imu_mode, _imu_rate), quiet=True),
    Fn(D + "get_value_max", "limits", "Read a maximum", "h,i,I*", "code",
       (Arg("setting", choices=((0, "Brightness"), (1, "Volume"), (2, "Lens tint"))),), quiet=True),

    Fn(D + "set_volume_level", "volume", "Set volume", "h,i", "code",
       (Arg("level", 0, 8, 4, max_from="volume"),), "volume", D + "get_volume_level", "Did the sound level change?", _PAUSES, quiet=True),
    Fn(D + "get_volume_level", "volume", "Read volume", "h", "value", (), "volume", quiet=True),

    Fn(D + "register_state_callback", "events", "Listen for changes", "h,@state", how="stream",
       eye="Press a button on the glasses. Did an event appear in the log?"),

    Fn(D + "set_log_level", "log", "Set detail", "i", "void",
       (Arg("level", choices=((0, "Silent"), (1, "Errors"), (2, "Info"), (3, "Debug")), default=1),),
       reads=D + "get_log_level", setting="log", quiet=True),
    Fn(D + "get_log_level", "log", "Read detail", "", "value", (), "log", quiet=True),
    Fn(D + "set_log_hook", "log", "Capture log lines", "@log", "void", how="session"),

    Fn(D + "create", "session", "Create", "p", "handle", how="session"),
    Fn(D + "initialize", "session", "Initialize", "h,z,z", how="session"),
    Fn(D + "start", "session", "Start", how="session"),
    Fn(D + "get_thread_id", "session", "Read thread IDs", "h,I4", quiet=True),
    Fn(D + "stop", "session", "Stop", how="session"),
    Fn(D + "shutdown", "session", "Shut down", how="session"),
    Fn(D + "destroy", "session", "Destroy", "h", "void", how="session"),

    Fn(D + "set_brightness_level", "brightness", "Set brightness", "h,i", "code",
       (Arg("level", 0, 8, 5, max_from="brightness"),), "brightness", D + "get_brightness_level",
       "Did the picture get brighter or dimmer?", _PAUSES, quiet=True),
    Fn(D + "get_brightness_level", "brightness", "Read brightness", "h", "value", (), "brightness", quiet=True),
    Fn(D + "set_duty_cycle", "duty", "Set duty cycle", "h,i", "code",
       (Arg("percent", 10, 100, 42, unit="%"),), "duty", D + "get_duty_cycle",
       "Did the picture get brighter or dimmer?", "VITURE’s presets are 30, 42 and 98. Below 10 the picture may vanish.", quiet=True),
    Fn(D + "get_duty_cycle", "duty", "Read duty cycle", "h", "value", (), "duty", quiet=True),
    Fn(D + "set_film_mode", "film", "Set tint", "h,f", "code",
       (Arg("tint", 0, 1, 1, max_from="film", whole=False),), "film", D + "get_film_mode",
       "Look at something bright. Did the lenses change?", quiet=True),
    Fn(D + "get_film_mode", "film", "Read tint", "h,F*", "code", (), "film", quiet=True),
    Fn(D + "set_display_mode", "mode", "Switch mode", "h,i", "code", (_mode,), "mode", D + "get_display_mode",
       "Did the picture come back in the new mode?",
       "The picture goes dark for a few seconds while the glasses and the desktop change together.", picture=True),
    Fn(D + "switch_dimension", "mode", "Switch 2D or 3D", "h,i", "code",
       (Arg("picture", choices=((0, "2D"), (1, "3D"))),), "mode", D + "get_display_mode",
       "Did the picture switch?", "Always 1080 lines at 60 Hz.", picture=True),
    Fn(D + "get_display_mode", "mode", "Read mode", "h", "value", (), "mode", quiet=True),

    Fn(D + "get_gl_pose_carina", "pose", "Read one pose", "h,P,d,S", "code",
       (Arg("look ahead", 0, 50, 16, unit=" ms"),), quiet=True),
    Fn(D + "set_dof_type_carina", "pose", "Choose tracking type", "h,i", how="session",
       note="Set between create and initialize, so changing it restarts the session."),
    Fn(D + "reset_origin_carina", "recenter", "Recenter here", "h,P0",
       eye="Did the scene in the glasses swing round to face you?"),
    Fn(D + "reset_pose_carina", "restart", "Restart tracking",
       note="Tracking drops out for a few seconds. Hold still until it is steady."),
    Fn(D + "register_callbacks_carina", "feeds", "Listen to the feeds", "h,@pose,@vsync,@imu,@stereo", how="session"),
    Fn(D + "set_auto_exposure_carina", "exposure", "Use automatic exposure", quiet=True),
    Fn(D + "set_manual_exposure_carina", "exposure", "Set manual exposure", "h,f,i", "code",
       (Arg("time", 0.01, 8, 4, 0.01, " ms", whole=False), Arg("gain", 0, 15, 4)),
       note="There is no way to read this back. Return to automatic when you finish."),

    Fn(C + "get_camera_vid", "camera", "Read camera vendor ID", "p", "value", quiet=True),
    Fn(C + "get_camera_pid", "camera", "Read camera product ID", "p", "value", quiet=True),
    Fn(C + "is_valid_camera", "camera", "Check camera IDs", "i,i", "flag",
       (Arg("vendor", choices=((0x0C45, "0c45"),), default=0x0C45), Arg("product", choices=((0x636B, "636b"),), default=0x636B)),
       quiet=True),
    Fn(C + "create", "camera", "Create", "i,i", "handle", how="session"),
    Fn(C + "start", "camera", "Start", "c,@color,u", how="session"),
    Fn(C + "is_streaming", "camera", "Ask if it is streaming", "c", "flag"),
    Fn(C + "stop", "camera", "Stop", "c", how="session"),
    Fn(C + "destroy", "camera", "Destroy", "c", "void", how="session"),

    _native("get_mode", "Read mode"), _native("set_mode", "Set mode", Arg("mode", choices=((0, "Bypass"), (1, "Native")))),
    _native("get_dof", "Read tracking"), _native("set_dof", "Set tracking", Arg("type", choices=((0, "None"), (1, "3DoF"), (2, "Smooth follow")))),
    _native("recenter_dof", "Recenter"),
    _native("get_display_mode", "Read display mode"), _native("set_display_mode", "Set display mode", Arg("mode", choices=((0x34, "1920×1200, 60 Hz"),), default=0x34)),
    _native("get_side_mode", "Read side mode"), _native("set_side_mode", "Set side mode", Arg("side", choices=_off_on)),
    _native("switch_dimension", "Switch 2D or 3D", Arg("picture", choices=((0, "2D"), (1, "3D")))),
    _native("get_display_distance", "Read distance"), _native("set_display_distance", "Set distance", Arg("distance", 1, 10, 5)),
    _native("get_display_size", "Read size"), _native("set_display_size", "Set size", Arg("size", 0, 4, 1)),

    Fn(D + "register_imu_raw_callback", "imu", "Listen to raw stream", "h,@old_raw"),
    Fn(D + "register_imu_pose_callback", "imu", "Listen to pose stream", "h,@old_pose"),
    Fn(D + "open_imu", "imu", "Open stream", "h,b,b", "code", (_imu_mode, _imu_rate)),
    Fn(D + "close_imu", "imu", "Close stream", "h,b", "code", (_imu_mode,)),
    Fn(D + "set_default_display_mode", "extras", "Set power-on mode", "h,i", "code", (_mode,),
       note="Models that support it remember this mode after power-off."),
    Fn(D + "set_display_mode_button_enabled", "extras", "Allow the 2D/3D button", "h,i", "code",
       (Arg("button", choices=_off_on, default=1),)),
    Fn(D + "get_wear_status", "extras", "Read wear sensor", "h,B*"),

    Fn(R + "init", "reports", "", how="never"),
    Fn(R + "glasses_bind", "reports", "", how="never"),
]



def picture_of(fn, value):
    """Width, height and refresh rate that a display call asks for."""
    mode = value if fn.name.endswith("set_display_mode") else 0x32 if value else 0x31
    size, rate = DISPLAY_MODES[mode].split(" ")[1].rstrip(","), DISPLAY_MODES[mode].split(", ")[1]
    return size.replace("×", "x"), int(rate.split()[0])


FUNCTIONS = {fn.name: fn for fn in TABLE}
GROUP_OF = {key: group for key, group, *_ in ROWS}


def describe():
    """The table as the page receives it."""
    return {
        "rows": [dict(zip(("key", "group", "title", "about"), row)) for row in ROWS],
        "functions": [asdict(fn) for fn in TABLE],
        "modes": DISPLAY_MODES,
    }
