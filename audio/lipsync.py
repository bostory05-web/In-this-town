"""Mouth shapes from a voice take, for the cartoon cast (24 a second): how open, and how round."""
import numpy as np


def mouth(y, sr):
    """per 1/24 s: openness 0..1 (loudness, gated, quick to open and a touch slower to close) and roundness 0..1
    (dark vowels like o/u: low spectral centroid), one frame early so the lips lead the sound a little"""
    hop = sr // 24; n = int(np.ceil(len(y) / hop)); yy = np.pad(y, (0, n * hop - len(y)))
    fr = yy.reshape(n, hop); rms = np.sqrt((fr ** 2).mean(1))
    spec = np.abs(np.fft.rfft(fr * np.hanning(hop), axis=1)); f = np.fft.rfftfreq(hop, 1 / sr)
    band = (f > 150) & (f < 4000); cen = (spec[:, band] * f[band]).sum(1) / (spec[:, band].sum(1) + 1e-9)
    m = np.clip((rms / (np.percentile(rms, 95) + 1e-9) - 0.12) / 0.75, 0, 1) ** 0.85
    for i in range(1, n): m[i] = max(m[i], m[i - 1] * 0.55)
    med = np.median(cen[m > 0.2]) if (m > 0.2).any() else 1000
    r = np.clip((0.85 * med - cen) / (0.45 * med), 0, 1) * (m > 0.15)
    m, r = np.roll(m, -1), np.roll(r, -1); m[-1] = r[-1] = 0
    return [round(float(v), 2) for v in m], [round(float(v), 2) for v in r]
