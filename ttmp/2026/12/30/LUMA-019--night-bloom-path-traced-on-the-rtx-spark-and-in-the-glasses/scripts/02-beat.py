#!/usr/bin/env python3
"""Sums up what ./glasses wrote about its timing: ./02-beat.py log …   The first line of each log is left out: there the beat is still being found."""
import re, sys
for path in sys.argv[1:]:
    r = []
    for l in open(path):
        m = re.match(r"(\d+) refreshes/s, (\d+) late\. Shown ([+-][\d.]+) ms from the aim, spread (\d+\.\d+)\..*?at most (\d+\.\d+),.*? (\d+) pairs/s.*?wrong by (\d+\.\d+) degrees, fastest turn (\d+)", l)
        if m: r.append([float(x) for x in m.groups()])
    r = r[1:]; n = len(r)
    if not n: print(path, "nothing to count"); continue
    mid = lambda i: sorted(x[i] for x in r)[n // 2]; q = max(1, n // 4); part = lambda s, i: sum(x[i] for x in s) / len(s)
    print(f"{path}: {n * 2 / 60:.1f} minutes. Late in 2 s: {part(r, 1):.2f} on average, at most {max(x[1] for x in r):.0f}, none in {sum(x[1] == 0 for x in r)} of {n}. From the aim: {mid(2):+.1f} ms. Pairs/s: {mid(5):.0f}, first quarter {part(r[:q], 5):.0f}, last quarter {part(r[-q:], 5):.0f}")
