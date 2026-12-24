# Figures for the report about the web page. python3 01-figures.py docs/pictures pictures-of-test/window.mjs window-at-900-m.jpg output-folder
import sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
docs, shots, window, out = sys.argv[1:5]
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 11, 'text.color': '#191919', 'figure.facecolor': 'white'})
glasses, page = plt.imread(f'{docs}/two-eyes.jpg'), plt.imread(window); r = [i.shape[1] / i.shape[0] for i in (glasses, page)]
fig, axes = plt.subplots(1, 2, figsize=(15, 15 / sum(r) + .45), gridspec_kw={'width_ratios': r})
for ax, i, t in zip(axes, (glasses, page), ('On the glasses: two pictures, 52° each', 'In a window: one picture, 85°')): ax.imshow(i); ax.axis('off'); ax.set_title(t, loc='left', fontsize=12)
fig.tight_layout(pad=.4, w_pad=1); fig.savefig(f'{out}/luma-010-two-ends.jpg', dpi=130, pil_kwargs={'quality': 87}); plt.close(fig)
fig, axes = plt.subplots(2, 2, figsize=(13, 8.7))
for ax, (f, t) in zip(axes.flat, (('title', 'The title waits while the land gets ready'), ('card', 'A page of the field guide, flat on the screen'), ('menu', 'The menu, without the rows about two eyes'), ('journal', 'The journal, kept by the browser'))): ax.imshow(plt.imread(f'{shots}/{f}.jpg')); ax.axis('off'); ax.set_title(t, loc='left', fontsize=12)
fig.tight_layout(pad=.5, h_pad=1.4); fig.savefig(f'{out}/luma-010-the-page.jpg', dpi=120, pil_kwargs={'quality': 86}); plt.close(fig)
