# Figures for the report about shadows. python3 06-figures-about-shadows.py pictures-from-script-05 output-folder
import sys
from math import cos, radians, sin
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch, Polygon
pics, out = sys.argv[1:3]
BLUE, ORANGE, AQUA, INK, SOFT, GRID = '#257de0', '#f47230', '#00b894', '#191919', '#666666', '#e4e4e4'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 11, 'text.color': INK, 'axes.labelcolor': SOFT, 'xtick.color': SOFT, 'ytick.color': INK, 'axes.edgecolor': GRID, 'figure.facecolor': 'white'})
def quiet(ax):
    for s in ('top', 'right', 'left'): ax.spines[s].set_visible(False)
    ax.tick_params(length=0); ax.grid(axis='x', color=GRID, lw=1); ax.set_axisbelow(True)
PLACES = ['Meadow, 520 m', 'Forest, 860 m', 'Desert, 1322 m']

# 1. With and without.
fig, axes = plt.subplots(2, 2, figsize=(13, 8.5))
for r, (m, name) in enumerate((('520_0', 'Meadow'), ('860_0', 'Forest'))):
    for c, on in enumerate(('with', 'without')):
        ax = axes[r][c]; ax.imshow(plt.imread(f'{pics}/{m}-{on}.jpg')); ax.axis('off'); ax.set_title(f'{name}, {on} the shadow map', loc='left', fontsize=12)
fig.tight_layout(pad=.6, h_pad=2); fig.savefig(f'{out}/luma-008-shadows-with-and-without.jpg', dpi=130, pil_kwargs={'quality': 86}); plt.close(fig)

# 2. The map itself.
fig, axes = plt.subplots(1, 3, figsize=(15, 5.9))
for ax, m, name, high in zip(axes, ('520_0', '860_0', '1322_0'), PLACES, (28.0, 46.0, 31.7)):
    ax.imshow(plt.imread(f'{pics}/{m}-map.jpg')); ax.axis('off'); ax.set_title(f'{name}. Sun {high:.0f}° high', loc='left', fontsize=12)
fig.legend(handles=[Patch(color='#d2d2ce', label='ground'), Patch(color=BLUE, label='stands still'), Patch(color=ORANGE, label='moves'), plt.Line2D([], [], color=INK, marker='o', ls='--', label='wearer and field of view')], loc='lower center', ncol=4, frameon=False, fontsize=12)
fig.tight_layout(pad=.6, rect=(0, .06, 1, 1)); fig.savefig(f'{out}/luma-008-shadow-maps.jpg', dpi=120, pil_kwargs={'quality': 88}); plt.close(fig)

# 3. The space that the map covers, from the side. Drawn from the numbers in castShadow: 24 m to each side, 45 m away, from 1 to 90 m deep.
h = radians(28); d = (cos(h), sin(h)); up = (-sin(h), cos(h)); at = lambda along, side: (d[0] * along + up[0] * side, d[1] * along + up[1] * side)
fig, ax = plt.subplots(figsize=(12, 6.6)); ax.set_aspect('equal'); ax.axis('off')
ax.add_patch(Polygon([at(44, -24), at(44, 24), at(-45, 24), at(-45, -24)], closed=True, fc=BLUE, alpha=.10, lw=0)); ax.add_patch(Polygon([at(44, -24), at(44, 24), at(-45, 24), at(-45, -24)], closed=True, fc='none', ec=BLUE, lw=2))
reach = 24 / sin(h)
ax.plot([-68, 68], [0, 0], color=SOFT, lw=2)
for s in range(-20, 21, 10): a, b = at(44, s), at(-s * d[1] and (s * up[1] / -d[1]), s); ax.annotate('', xy=b, xytext=a, arrowprops=dict(arrowstyle='->', color=ORANGE, lw=1.4))
ax.plot([0], [0], 'o', ms=9, color=INK, mec='white', mew=2); ax.text(0, -5, 'middle of the map,\n6 m ahead of the wearer', ha='center', va='top', fontsize=11)
for s in (-1, 1): ax.plot([s * reach] * 2, [-1, -46], color=SOFT, lw=1)
ax.annotate('', xy=(-reach, -45), xytext=(reach, -45), arrowprops=dict(arrowstyle='<->', color=INK, lw=1.2, shrinkA=0, shrinkB=0)); ax.text(14, -44, f'48 m / sin 28° = {2 * reach:.0f} m of ground', ha='center', va='bottom', fontsize=11)
x, y = at(44, 0); ax.text(x + 3, y + 1, 'near plane, 1 m from\nthe camera of the sun', fontsize=11, va='center'); x, y = at(8, 24); ax.text(x - 2, y + 3, '48 m = 2048 cells of 2.3 cm', fontsize=11, rotation=28, rotation_mode='anchor', ha='center')
ax.set_xlim(-72, 78); ax.set_ylim(-49, 48); fig.tight_layout(pad=.4); fig.savefig(f'{out}/luma-008-shadow-space.png', dpi=130); plt.close(fig)

# 4. One piece of work, four readings.
fig, axes = plt.subplots(1, 2, figsize=(12, 4.1), sharex=True, sharey=True); H = .30
for ax, title, calm, busy in ((axes[0], 'Alone, in a loop', (1.1, 1.3, 1.2), (3.3, 3.4, 2.8)), (axes[1], 'In the running game', (4.7, 2.8, 3.8), (6.5, 6.4, 6.8))):
    quiet(ax); ax.set_title(title, loc='left', fontsize=12)
    for i in range(3):
        for v, c, o in ((calm[i], BLUE, -H / 2 - .02), (busy[i], ORANGE, H / 2 + .02)): ax.barh(i + o, v, H, color=c); ax.text(v + .1, i + o, f'{v:.1f}', va='center', fontsize=10.5)
    ax.set_yticks(range(3), PLACES); ax.set_xlim(0, 7.6); ax.set_xlabel('ms on the processor for one shadow map')
axes[0].invert_yaxis(); fig.legend(handles=[Patch(color=BLUE, label='quiet computer'), Patch(color=ORANGE, label='another program uses half of the processor')], loc='lower center', ncol=2, frameon=False)
fig.tight_layout(pad=.6, rect=(0, .08, 1, 1)); fig.savefig(f'{out}/luma-008-shadow-four-readings.png', dpi=130); plt.close(fig)

# 5. The pace. Two runs of script 04.
WAYS = ['Without a pause', "At the game's pace, nothing between", "At the game's pace, processor kept awake", "At the game's pace, eyes drawn between"]
RUNS = [((1.2, 2.5, 1.1, 1.8), (1.2, 2.3, 1.1, 2.7)), ((1.2, 2.1, 1.1, 2.3), (1.1, 2.1, 1.0, 1.9)), ((1.0, 2.2, 1.0, 2.3), (1.1, 1.5, 1.1, 2.0))]
fig, ax = plt.subplots(figsize=(12, 3.9)); quiet(ax)
for p, (runs, c) in enumerate(zip(RUNS, (BLUE, ORANGE, AQUA))):
    for run in runs: ax.plot(run, [w + (p - 1) * .2 for w in range(4)], 'o', ms=10, color=c, mec='white', mew=2)
ax.set_yticks(range(4), WAYS); ax.invert_yaxis(); ax.set_xlim(0, 3.1); ax.set_xlabel('ms on the processor for one shadow map (medians of two runs)')
fig.legend(handles=[plt.Line2D([], [], color=c, marker='o', ls='', ms=9, label=n) for c, n in zip((BLUE, ORANGE, AQUA), PLACES)], loc='lower center', ncol=3, frameon=False)
fig.tight_layout(pad=.6, rect=(0, .09, 1, 1)); fig.savefig(f'{out}/luma-008-shadow-pace.png', dpi=130); plt.close(fig)
