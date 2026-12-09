#!/usr/bin/env python3
"""The cartoon crew's voice auditions -> a demo reel's soundtrack, mouth shapes and captions.

Voices are Chatterbox (no Kokoro, no pitch shifting: those made the old voices robotic and smeared, like an echo),
cloned from short clips of real readers in LibriTTS-R (CC BY 4.0, public-domain LibriVox recordings), two voices
per role. Dry and close: no room, no reverb, no panning; only the deck's sea and gulls quietly underneath.
The narrator's long pauses are shortened (the channel's pace), nothing else is stretched.

  /tmp/claude-0/cbenv/bin/python audio/crew_voices.py <takes_dir>
  -> build/epcrew/aud/*.wav, build/epcrew/soundtrack.wav, build/epcrew/timeline.json, film/js/epcrew/timing.js,
     build/epcrew/labels.ass (role + VOICE 1/2 cards); captions: python3 render/captions.py build/epcrew/timeline.json ..."""
import json, os, subprocess, sys, wave
import numpy as np, soundfile as sf, librosa

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = os.path.join(ROOT, 'build', 'epcrew'); AUD = os.path.join(OUT, 'aud'); os.makedirs(AUD, exist_ok=True)
SR = 48000
TEXT = {'narr': "In seventeen sixteen, the youngest pirate on the ship got every job nobody wanted.",
        'capt': "Listen up, you lot! We sail at dawn, and nobody touches my rum.",
        'bos': "Oi, kid! You call that clean? Scrub it again!",
        'finn': "Again? But I already scrubbed it three times!",
        'ruth': "Easy, Haldor. The boy's been up since four. Let him eat something."}
NAME = {'narr': 'NARRATOR', 'capt': 'CAPTAIN CRANE', 'bos': 'BOSUN HALDOR', 'finn': 'FINN (12)', 'ruth': 'FIRST MATE RUTH'}
ORDER = ['narr', 'capt', 'bos', 'finn', 'ruth']


def load(p):
    y, sr = sf.read(p)
    if y.ndim > 1: y = y.mean(1)
    return librosa.resample(y, orig_sr=sr, target_sr=SR) if sr != SR else y


def tighten(y, top_db=38, keep=0.14, longer=0.24):
    """shorten pauses longer than `longer` s to `keep` s (the narrator's pace); nothing is time-stretched"""
    iv = librosa.effects.split(y, top_db=top_db, frame_length=1024, hop_length=256)
    out, prev = [], None
    for a, b in iv:
        if prev is not None:
            gap = (a - prev) / SR
            out.append(np.zeros(int(min(gap, keep if gap > longer else gap) * SR)))
        out.append(y[a:b]); prev = b
    return np.concatenate(out)


def clean(y):
    y = y - np.mean(y)
    from scipy import signal
    y = signal.sosfilt(signal.butter(2, 70, 'highpass', fs=SR, output='sos'), y)
    r = np.sqrt(np.mean(y[np.abs(y) > 0.02 * np.abs(y).max()] ** 2)); y = y / (r + 1e-9) * 0.1
    return np.concatenate([np.zeros(int(0.02 * SR)), y, np.zeros(int(0.05 * SR))])


def mouth(y):
    """per 1/24 s: mouth openness 0..1 (loudness, gated, quick to open, a touch slower to close) and roundness 0..1
    (dark vowels like o/u: low spectral centroid), one frame early so the lips lead the sound a little"""
    hop = SR // 24; n = int(np.ceil(len(y) / hop)); yy = np.pad(y, (0, n * hop - len(y)))
    fr = yy.reshape(n, hop); rms = np.sqrt((fr ** 2).mean(1))
    spec = np.abs(np.fft.rfft(fr * np.hanning(hop), axis=1)); f = np.fft.rfftfreq(hop, 1 / SR)
    band = (f > 150) & (f < 4000); cen = (spec[:, band] * f[band]).sum(1) / (spec[:, band].sum(1) + 1e-9)
    m = np.clip((rms / (np.percentile(rms, 95) + 1e-9) - 0.12) / 0.75, 0, 1) ** 0.85
    for i in range(1, n): m[i] = max(m[i], m[i - 1] * 0.55)
    med = np.median(cen[m > 0.2]) if (m > 0.2).any() else 1000
    r = np.clip((0.85 * med - cen) / (0.45 * med), 0, 1) * (m > 0.15)
    m, r = np.roll(m, -1), np.roll(r, -1); m[-1] = r[-1] = 0
    return [round(float(v), 2) for v in m], [round(float(v), 2) for v in r]


def words_of(path, at, text, who, asr):
    segs, _ = asr.transcribe(path, word_timestamps=True, language='en')
    ws = [w for s in segs for w in s.words]; K = text.replace('seventeen sixteen', '1716').split()
    if len(K) == len(ws): T = [(w.start, w.end) for w in ws]
    else:  # spread the script's words over the heard span, by length
        a, b = ws[0].start, ws[-1].end; n = sum(len(k) + 2 for k in K); c = a; T = []
        for k in K: d = (b - a) * (len(k) + 2) / n; T.append((c, c + d)); c += d
    return [{'w': k, 't0': round(at + s, 3), 't1': round(at + e, 3), 'who': who} for k, (s, e) in zip(K, T)]


if __name__ == '__main__':
    from faster_whisper import WhisperModel
    asr = WhisperModel('small.en', device='cpu', compute_type='int8')
    t, seq, lip, words = 0.3, [], {}, []
    for role in ORDER:
        for opt, tag in ((1, 'A'), (2, 'B')):
            rid = f'{role}_{tag}'; y = load(os.path.join(SRC, rid + '.wav'))
            y, _ = librosa.effects.trim(y, top_db=40)
            if role == 'narr': y = tighten(y)
            y = clean(y); p = os.path.join(AUD, rid + '.wav'); sf.write(p, y, SR, subtype='PCM_16')
            d = len(y) / SR; m, r = mouth(y); lip[rid] = {'m': m, 'r': r}
            seq.append({'id': rid, 'role': role, 'opt': opt, 'at': round(t, 3), 'dur': round(d, 3)})
            words += words_of(p, t, TEXT[role], 'n' if role == 'narr' else 'd', asr)
            print(f'{rid}: {d:.2f}s at {t:.2f}', flush=True)
            t += d + (0.55 if opt == 1 else 0.85)
    DUR = round(t + 3.2, 2)  # + the group photo
    json.dump({'lines': seq, 'words': words}, open(os.path.join(OUT, 'timeline.json'), 'w'), indent=1)
    os.makedirs(os.path.join(ROOT, 'film/js/epcrew'), exist_ok=True)
    open(os.path.join(ROOT, 'film/js/epcrew/timing.js'), 'w').write(
        '// generated by audio/crew_voices.py: the takes in order (role, voice 1/2, start, length), mouth shapes (24/s)\n'
        f'export const SEQ = {json.dumps(seq)};\nexport const LIP = {json.dumps(lip)};\nexport const DUR = {DUR};\n')
    # the soundtrack: the takes, dry and centred, over a quiet sea and a few gulls (the deck they stand on)
    N = int(DUR * SR); mix = np.zeros(N)
    for q in seq:
        y, _ = sf.read(os.path.join(AUD, q['id'] + '.wav')); i = int(q['at'] * SR); mix[i:i + len(y)] += y[:N - i]
    rng = np.random.default_rng(3)
    from scipy import signal
    pink = signal.lfilter([0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400], rng.standard_normal(N))
    tt = np.arange(N) / SR; swell = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * tt) ** 2
    sea = signal.sosfilt(signal.butter(2, 650, 'lowpass', fs=SR, output='sos'), pink) * swell
    sea = sea / (np.sqrt((sea ** 2).mean()) + 1e-9) * 0.006
    for g0 in np.arange(1.5, DUR - 1, 7.3):
        n = int(0.45 * SR); u = np.arange(n) / SR; fq = np.interp(u, [0, 0.13, 0.45], [1500, 2100, 1150]); ph = 2 * np.pi * np.cumsum(fq) / SR
        sea[int(g0 * SR):int(g0 * SR) + n] += (np.sin(ph) + 0.5 * np.sin(2 * ph)) * np.sin(np.pi * u / 0.45) ** 1.5 * 0.004
    st = np.vstack([mix + sea, mix + np.roll(sea, 2400)])
    f = int(0.3 * SR); st[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(OUT, 'soundtrack_raw.wav'); sf.write(raw, st.T, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', str(SR), os.path.join(OUT, 'soundtrack.wav')], check=True)
    # role + voice cards (top left) for the reel
    S = 1.0; ev = []
    ts = lambda x: f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}'
    for q in seq:
        a = max(0, q['at'] - 0.12); b = q['at'] + q['dur'] + (0.4 if q['opt'] == 1 else 0.7)
        ev.append(f"Dialogue: 1,{ts(a)},{ts(b)},Lab,,0,0,0,,{{\\fad(80,80)}}{NAME[q['role']]}\\N{{\\c&H00E6FF&\\fs52}}VOICE {q['opt']}")
    json.dump(ev, open(os.path.join(OUT, 'labels.json'), 'w'))
    print('timeline', DUR, 's;', len(words), 'words')
