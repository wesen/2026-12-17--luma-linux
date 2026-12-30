# What the files of undersound.mjs sound like, as numbers and as pictures: python3 test/undersound.py FOLDER [name …]
# For each file: how loud it is over time, its peaks, how much of it is low, middle and high, how different the two ears are, jumps that one would hear as a click, and whether something comes round again so soon that one notices. FOLDER/NAME.png has the picture.
# A is how well an ear hears a tone when it is quiet: of 50 hertz it notices a thirtieth.
import sys, json, glob, os, numpy as np
from scipy.io import wavfile
from scipy.signal import stft, resample_poly, butter, sosfilt
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
folder = sys.argv[1]; names = sys.argv[2:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(folder + '/*.wav'))]; db = lambda v: 10 * np.log10(np.maximum(v, 1e-12)); A = lambda f: (12194 ** 2 * f ** 4 / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2) + 1e-9) * 1.2589) ** 2; BANDS = [('deep', 20, 90), ('low', 90, 350), ('middle', 350, 2000), ('high', 2000, 7000), ('air', 7000, 20000)]
def one(name):
    rate, x = wavfile.read(f'{folder}/{name}.wav'); x = x.astype(np.float64) / 32767; n = len(x); info = json.load(open(f'{folder}/{name}.json')); L, R = x[:, 0], x[:, 1]; print(f'\n== {name}: {n / rate:.1f} s')
    # Loudness: windows of 400 ms, one every 100 ms, both ears together.
    w, h = int(.4 * rate), int(.1 * rate); c = np.concatenate([[0], np.cumsum((L ** 2 + R ** 2) / 2)]); at = np.arange(0, n - w, h); r = db((c[at + w] - c[at]) / w); top = max(np.abs(resample_poly(x[:, k], 4, 1)).max() for k in (0, 1)); q = np.percentile(r, [5, 25, 50, 75, 95])
    print(f'level in dBFS (400 ms): quietest {r.min():.0f}, 5% {q[0]:.0f}, 25% {q[1]:.0f}, middle {q[2]:.0f}, 75% {q[3]:.0f}, 95% {q[4]:.0f}, loudest {r.max():.0f}; peak {20 * np.log10(top + 1e-9):.1f} dBFS'); X = np.fft.rfft(x, axis=0); wa = np.fft.irfft(X * np.sqrt(A(np.fft.rfftfreq(n, 1 / rate)))[:, None], n, axis=0); ca = np.concatenate([[0], np.cumsum(np.mean(wa ** 2, axis=1))]); ra = db((ca[at + w] - ca[at]) / w); qa = np.percentile(ra, [5, 25, 50, 75, 95]); second = lambda y: ' '.join(f'{db(np.mean(y[i:i + rate] ** 2)):.0f}' for i in range(0, n - rate + 1, rate))
    print(f'as an ear hears it, in dB(A): 5% {qa[0]:.0f}, 25% {qa[1]:.0f}, middle {qa[2]:.0f}, 75% {qa[3]:.0f}, 95% {qa[4]:.0f}, loudest {ra.max():.0f}'); print('each second, plain:', second(x)); print('each second, (A):  ', second(wa))
    # Balance: share of each band in the energy, and its own level.
    f, t, Z = stft(x.T, rate, nperseg=8192, noverlap=8192 - 2048); P = np.abs(Z) ** 2; S = P.mean(0); total = S.sum(); rows = []
    for label, a, b in BANDS:
        k = (f >= a) & (f < b); own = P[:, k].sum(1); e = own.mean(0); rows.append(f'{label} {db(2 * e.mean()):.0f} dBFS ({100 * e.sum() / total:.0f}%), ears {db(own[0].mean()) - db(own[1].mean()):+.1f} dB')
    print('balance:', ' · '.join(rows)); m, s = (L + R) / 2, (L - R) / 2; sos = butter(4, 200, 'high', fs=rate, output='sos'); lh, rh = sosfilt(sos, L), sosfilt(sos, R); print(f'width: side against middle {db(np.mean(s ** 2)) - db(np.mean(m ** 2)):.1f} dB, above 200 Hz the ears agree {np.corrcoef(lh, rh)[0, 1]:.2f} (1: the same in both)')
    # Clicks: a jump in the wave that is far larger than what the neighborhood does, in both directions of time, with nothing of its kind around it.
    jumps = []
    for ch, y in (('left', L), ('right', R)):
        d = np.abs(np.diff(y, 2)); k = 480; pad = np.pad(d, (k, k)); cs = np.concatenate([[0], np.cumsum(pad ** 2)]); around = np.sqrt((cs[2 * k:2 * k + len(d)] - cs[:len(d)] - 0) / (2 * k)) + 2e-6; ratio = d / around; hits = np.where((ratio > 13) & (d > 6e-4))[0]; last = -1e9
        for i in hits:
            if i - last > .02 * rate: jumps.append((i / rate, ch, 20 * np.log10(d[i])))
            last = i
    print(f'{len(jumps)} sharp jumps:', ', '.join(f'{t_:.2f} s {ch} {v:.0f} dB' for t_, ch, v in jumps[:14]))
    # Does something come round? The course of 24 bands is compared with itself, shifted by 1.5 to 33 seconds.
    edges = np.geomspace(40, 12000, 25); E = np.array([db(P.mean(0)[(f >= a) & (f < b)].sum(0) + 1e-13) for a, b in zip(edges[:-1], edges[1:])]); fps = rate / 2048; hop = 8; from numpy.lib.stride_tricks import sliding_window_view as win
    E = E - np.apply_along_axis(lambda v: np.convolve(np.pad(v, 47, mode='edge'), np.ones(95) / 95, 'valid'), 1, E); E = E / (E.std(1, keepdims=True) + 1.5); T = E.shape[1]; best = []
    for lag in range(int(1.5 * fps), min(T // 2, int(33 * fps))): a, b = E[:, lag:], E[:, :-lag]; per = (a * b).mean(1) / np.sqrt((a * a).mean(1) * (b * b).mean(1) + 1e-9); best.append((lag / fps, per.max(), per.mean(), edges[per.argmax()]))
    best.sort(key=lambda q: -q[1]); shown = []
    for lag, hi, mean, band in best:
        if all(abs(lag - o[0]) > .6 for o in shown): shown.append((lag, hi, mean, band))
        if len(shown) == 5: break
    print('comes round:', ', '.join(f'after {lag:.1f} s {hi:.2f} at {band:.0f} Hz (all bands {mean:.2f})' for lag, hi, mean, band in shown))
    # Who is it? The mean level of every voice, and how long it can be heard at all.
    rows = {k: np.array([max(v) if v else -120 for v in row], float) for k, row in info['rows'].items()}; keep = [k for k in sorted(rows, key=lambda k: -db(np.mean(10 ** (rows[k] / 10)))) if rows[k].max() > -72]; wt = info.get('weight', {}); print('voices, in dB(A) (mean of when it sounds, loudest half second, share of the time, [plain]):', ' · '.join(f'{k} {db(np.mean(10 ** (rows[k][rows[k] > -80] / 10))) + wt.get(k, 0):.0f}/{rows[k].max() + wt.get(k, 0):.0f}/{100 * np.mean(rows[k] > -72):.0f}% [{rows[k].max():.0f}]' for k in sorted(keep, key=lambda k: -rows[k].max() - wt.get(k, 0))[:26])); side = {k: max(((v[0] - v[1]) for v in info['rows'][k] if v and max(v) > -62), key=abs, default=0) for k in keep}; print('largest difference between the ears, in dB (+: left):', ' · '.join(f'{k} {side[k]:+.0f}' for k in keep[:20])); print('once:', ', '.join(f'{t_:.0f} s {w_}{"" if who in ("undertone", "visitor") else " (" + who + ")"} {far:.0f} m' for t_, w_, who, far in info['once'] if w_ != 'tread'), '· steps', sum(1 for q in info['once'] if q[1] == 'tread'))
    # The picture.
    plt.style.use('dark_background'); fig, ax = plt.subplots(4, 1, figsize=(17, 15), gridspec_kw={'height_ratios': [3, 3, 1.6, .22 * min(24, len(keep)) + .6]}, constrained_layout=True); G = np.geomspace(28, 17000, 240)
    for k, label in ((0, 'left'), (1, 'right')):
        D = db(2 * P[k]); img = np.array([np.interp(G, f, D[:, i]) for i in range(D.shape[1])]).T; ax[k].imshow(img, origin='lower', aspect='auto', extent=[0, n / rate, 0, 1], cmap='magma', vmin=-105, vmax=-35); ticks = [50, 100, 200, 500, 1000, 2000, 5000, 10000]; ax[k].set_yticks([np.log(v / 28) / np.log(17000 / 28) for v in ticks], [str(v) for v in ticks]); ax[k].set_title(f'{name}, {label} ear', loc='left')
    tt = at / rate + .2; ax[2].plot(tt, r, color='w', lw=1.2); ax[2].plot(tt, ra, color='#6f9', lw=1.2); pk = np.array([np.abs(x[i:i + w]).max() for i in at]); ax[2].plot(tt, 20 * np.log10(pk + 1e-9), color='#f66', lw=.7); ax[2].plot(tt, db(np.array([np.mean(L[i:i + w] ** 2) for i in at])) - db(np.array([np.mean(R[i:i + w] ** 2) for i in at])) - 70, color='#6cf', lw=.8); ax[2].axhspan(-45, -30, color='w', alpha=.07); ax[2].set_ylim(-85, 0); ax[2].set_xlim(0, n / rate); ax[2].set_title('white: level, green: level in dB(A), red: peak, blue: left minus right (its zero is at -70)', loc='left')
    for t_, ch, v in jumps: ax[2].axvline(t_, color='#fc6', lw=.6)
    show = keep[:24]; M = np.array([rows[k] for k in show]) if show else np.zeros((1, 1)); kept = info.get('keep'); M = np.concatenate([M[:, int(a * 2):int(b * 2)] for a, b in kept], 1) if kept else M; ax[3].imshow(M, aspect='auto', extent=[0, n / rate, len(show), 0], cmap='viridis', vmin=-72, vmax=-24, interpolation='nearest'); ax[3].set_yticks(np.arange(len(show)) + .5, show, fontsize=8); fig.savefig(f'{folder}/{name}.png', dpi=72); plt.close(fig)
for name in names: one(name)
