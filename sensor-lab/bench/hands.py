"""Finds hands in camera pictures. Runs in .venv as its own process.

Reads pictures on stdin, each as three big-endian numbers (picture number, how
many hands to look for, size) and a JPEG. Answers each with one JSON line.
"""
import json
import math
import os
import struct
import sys
import time

CLOSE_CM, OPEN_CM = 1.8, 3.0      # two limits, so a hand near one does not flicker


class Pinch:
    """Whether thumb tip and index tip touch, for each side."""

    def __init__(self):
        self.held = {"left": False, "right": False}

    def update(self, gaps):
        for side in self.held:
            gap = gaps.get(side)
            # A hand that leaves the picture lets go.
            self.held[side] = gap is not None and gap < (OPEN_CM if self.held[side] else CLOSE_CM)
        return self.held


def go_offline():
    """Leaves this process without a network, before any library is loaded.

    MediaPipe connects to Google's logging service while it runs, and has no
    setting to turn that off. Raises OSError if the system refuses.
    """
    os.unshare(os.CLONE_NEWUSER | os.CLONE_NEWNET)


def describe(found, pinch):
    """The model's answer in centimetres and picture fractions."""
    hands = []
    for points, world, sides in zip(found.hand_landmarks, found.hand_world_landmarks, found.handedness):
        gap = 100 * math.dist(*((world[i].x, world[i].y, world[i].z) for i in (4, 8)))
        hands.append({"side": sides[0].category_name.lower(), "sure": round(sides[0].score, 2), "gap": round(gap, 1),
                      "points": [[round(p.x, 4), round(p.y, 4)] for p in points],
                      "world": [[round(100 * v, 1) for v in (p.x, p.y, p.z)] for p in world]})
    held = pinch.update({hand["side"]: hand["gap"] for hand in hands})
    for hand in hands:
        hand["pinch"] = held[hand["side"]]
    return hands


def main():
    # The library prints to stdout too. Keep the real one for answers only.
    answers = os.fdopen(os.dup(1), "w", buffering=1)
    os.dup2(2, 1)
    try:
        go_offline()
    except OSError as error:
        print(json.dumps({"error": f"it could not be cut off from the internet ({error.strerror})"}), file=answers)
        return
    import cv2
    import mediapipe as mp
    import numpy as np
    from mediapipe.tasks.python import BaseOptions, vision

    def finder(count):
        return vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=sys.argv[1]), running_mode=vision.RunningMode.VIDEO, num_hands=count))

    find, looking_for, pinch, clock = None, 0, Pinch(), 0
    while len(head := sys.stdin.buffer.read(12)) == 12:
        number, count, size = struct.unpack("!III", head)
        jpeg = sys.stdin.buffer.read(size)
        began = time.perf_counter()
        if count != looking_for:
            find, looking_for = finder(count), count
        hands = []
        picture = cv2.imdecode(np.frombuffer(jpeg, np.uint8), cv2.IMREAD_REDUCED_COLOR_2)    # half size is plenty
        if picture is not None:
            clock = max(clock + 1, int(time.monotonic() * 1000))                             # must always increase
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(picture, cv2.COLOR_BGR2RGB))
            hands = describe(find.detect_for_video(image, clock), pinch)
        print(json.dumps({"number": number, "ms": round((time.perf_counter() - began) * 1000, 1), "hands": hands}), file=answers)


if __name__ == "__main__":
    main()
