# Figures for the report about the right eye. python3 06-figures.py pictures-of-lend-and-05 output-folder
import sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch, Rectangle
pics, out = sys.argv[1:3]
BLUE, ORANGE, AQUA, INK, SOFT, GRID = '#257de0', '#f47230', '#00b894', '#191919', '#666666', '#e4e4e4'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 11, 'text.color': INK, 'axes.labelcolor': SOFT, 'xtick.color': SOFT, 'ytick.color': INK, 'axes.edgecolor': GRID, 'figure.facecolor': 'white'})
# 1. What is taken.
fig, axes = plt.subplots(2, 2, figsize=(13, 8.7))
for r, (m, name) in enumerate((('520', 'Meadow'), ('860', 'Forest'))):
    for c, (f, title) in enumerate((('ink-lent', f'{name}: the finished picture of the right eye'), ('taken', f'{name}: where its pixels come from'))):
        ax = axes[r][c]; ax.imshow(plt.imread(f'{pics}/{m}-{f}.png')); ax.axis('off'); ax.set_title(title, loc='left', fontsize=12)
fig.legend(handles=[Patch(color='#5b87b8', label='taken, nearer than 40 m'), Patch(color='#a294c4', label='taken, farther than 40 m or sky'), Patch(color='#eb6834', label='drawn')], loc='lower center', ncol=3, frameon=False)
fig.tight_layout(pad=.6, h_pad=1.6, rect=(0, .035, 1, 1)); fig.savefig(f'{out}/luma-009-what-is-taken.jpg', dpi=130, pil_kwargs={'quality': 86}); plt.close(fig)
# 2. Milliseconds on the GPU for the right eye. Run 1 as bars (all, scene, outlines), run 2 as a mark.
ROWS = [('Meadow, 520 m', (10.62, 6.43, 2.95), (5.00, 3.23, 1.00), 16.51, 7.30), ('Forest, 860 m', (31.55, 21.78, 2.90), (12.47, 7.88, 1.15), 31.80, 15.85), ('Desert, 1322 m', (12.95, 7.96, 2.52), (7.16, 5.09, 1.00), 13.26, 4.85)]
fig, ax = plt.subplots(figsize=(12, 4.7)); ax.grid(axis='x', color=GRID, lw=1); ax.set_axisbelow(True); ax.tick_params(length=0); ticks = []
for s in ('top', 'right', 'left'): ax.spines[s].set_visible(False)
for i, (name, alone, lent, a2, l2) in enumerate(ROWS):
    for k, (v, again, how) in enumerate(((alone, a2, 'drawn alone'), (lent, l2, 'from the left'))):
        y = i * 2.5 + k; x = 0; ticks.append((y, f'{name}, {how}'))
        for part, c in ((v[1], BLUE), (v[2], ORANGE), (v[0] - v[1] - v[2], AQUA)): ax.barh(y, part - .08, .66, left=x, color=c); x += part
        ax.plot([again] * 2, [y - .45, y + .45], color=INK, lw=2); ax.text(max(x, again) + .4, y, f'{v[0]:.1f}   (again: {again:.1f})', va='center')
ax.set_yticks([y for y, _ in ticks], [n for _, n in ticks]); ax.invert_yaxis(); ax.set_xlim(0, 39); ax.set_xlabel('ms on the GPU for the right eye, on a busy computer')
fig.legend(handles=[Patch(color=BLUE, label='triangles and colors'), Patch(color=ORANGE, label='outlines'), Patch(color=AQUA, label='glow, print and the rest'), plt.Line2D([], [], color=INK, lw=2, label='total in a second run')], loc='lower center', ncol=4, frameon=False)
fig.tight_layout(pad=.6, rect=(0, .07, 1, 1)); fig.savefig(f'{out}/luma-009-eye-times.png', dpi=130); plt.close(fig)
# 3. Twelve refreshes at the three levels.
def refreshes(level, n=12):
    order, at, moment, rows = ['step', 'left', 'right'], 0, 0, []
    def step():
        nonlocal at, moment
        job = order[at]; dark = job == 'step' and moment % 2 == 0; at = (at + 1) % 3; moment += job == 'right'; return (job, dark)
    for _ in range(n):
        jobs = [step()]
        if jobs[0][0] == 'right' and (level == 2 or level == 1 and moment % 2): jobs.append(step())
        rows.append(jobs)
    return rows
fig, ax = plt.subplots(figsize=(13, 3.7)); ax.axis('off')
SHOW = {('step', False): ('move', AQUA), ('step', True): ('move +\nshadows', '#00836a'), ('left', False): ('left', BLUE), ('right', False): ('right', ORANGE)}
for level, name in enumerate(('Level 0\n20 a second', 'Level 1\n24 a second', 'Level 2\n30 a second')):
    y = -level * 1.25; ax.text(-.15, y + .5, name, ha='right', va='center')
    for x, jobs in enumerate(refreshes(level)):
        for j, job in enumerate(jobs):
            text, c = SHOW[job]; w = .94 / len(jobs); ax.add_patch(Rectangle((x + .03 + j * w, y), w - .03, 1, fc=c, lw=0)); ax.text(x + .03 + j * w + w / 2 - .015, y + .5, text, ha='center', va='center', color='white', fontsize=10 if len(jobs) == 1 else 7.2 if job[1] else 8.5, fontweight='bold')
for x in range(13): ax.plot([x + .0] * 2, [-2.6, 1.1], color=GRID, lw=1, zorder=0)
ax.annotate('', xy=(1, 1.22), xytext=(0, 1.22), arrowprops=dict(arrowstyle='<->', color=SOFT, shrinkA=0, shrinkB=0)); ax.text(1.1, 1.22, 'one refresh of the display, 16.7 ms', va='center', color=SOFT)
ax.set_xlim(-1.5, 12.1); ax.set_ylim(-2.65, 1.45); fig.tight_layout(pad=.4); fig.savefig(f'{out}/luma-009-levels.png', dpi=130); plt.close(fig)
for level in range(3): print(level, [' + '.join(j + ('*' if d else '') for j, d in r) for r in refreshes(level)])
