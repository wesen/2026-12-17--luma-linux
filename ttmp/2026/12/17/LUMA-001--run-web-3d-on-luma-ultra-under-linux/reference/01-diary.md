---
Title: Diary
Ticket: LUMA-001
Status: active
Topics:
    - websocket
    - backend
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-17T09:51:34.981261571-05:00
WhatFor: ""
WhenToUse: ""
---

# Diary

## Step 1: Identify the two independent connections

I compared the downloads and checked which device and display could actually carry the demo. The screen was attached but disabled. Enabling it produced a second monitor while the USB control node still needed access.

### Prompt Context
**User prompt (verbatim):** "Look at ~/Downloads/viture-web3d.zip and ~/Downloads/index(1).html and create a docmgr ticket and design doc to make it work on tis computer with the attached viture."

**User prompt (verbatim):** "then implement and commit at appropriate intervals and keep a detailed diary as you work (using the diary format from the skill)"

**Assistant interpretation:** Design, run and document this starter locally.

**Inferred user intent:** See the demo on the glasses and use their motion.

### What I did
Compared both pages with diff and sha256sum. Used lsusb, sysfs EDID, xrandr and ctypes to separate video from tracking.

### Why
An illuminated display alone says nothing about pose support.

### What worked
Both pages hash to ce665918e66f8a8c9c10c82053eaf7224999f65c8dc69f2bce7471212c9a3ad0. Python imported websockets 16.0. npm resolved three@0.187.0.

### What didn't work
Sandbox lsusb returned "unable to initialize libusb: -99". Host lsusb succeeded. Host sudo -n true reported "sudo: a password is required". python3 -c 'import ctypes; ctypes.CDLL("libglasses.so")' reaches "OSError: libglasses.so: cannot open shared object file: No such file or directory". Python import playwright gave "ModuleNotFoundError: No module named 'playwright'".

### What I learned
USB 003/017 was root:root 0664. The SDK is separate from the archive.

### What was tricky to build
DP-2 showed connected without an active geometry. Running xrandr --output DP-2 --mode 1920x1200 --rate 60 --right-of eDP-1 changed the active monitor count from one to two.

### What warrants a second pair of eyes
Check SDK version and prediction units against the installed headers.

### What should be done in the future
Verify browser rendering and obtain a real pose trace.

### Code review instructions
Compare bridge/viture_bridge.py poll and web/index.html enterGlassesMode with the design. Run xrandr --listmonitors.

### Technical details
Chrome 138.0.7204.168, pnpm 10.15.1. The current mode uses one full-width image.
