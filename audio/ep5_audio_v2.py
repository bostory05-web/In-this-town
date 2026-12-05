#!/usr/bin/env python3
"""LOST LEGENDS Ep. 005, v2 soundtrack for the re-cut (build/ep5/cut/edl.json).
Same score and sound design as ep5_audio.py, but every cue is placed through the edit: a cue's film time is
mapped to its time in the cut (a cue that starts inside a removed piece starts at the next kept frame, its
head trimmed), so music and effects stay in sync with the picture and nothing is chopped mid-note.
Voices: Chatterbox takes from build/ep5/narration_v2 (see audio/ep5_voices.py). Narrator dry and close;
dialogue dry and close (no room reverb, no panning); the ghost's line gets only a short, soft tail.
The cold open (teaser) is cut from the same stems (dialogue + bed, no narrator) and put in front.
Usage: python3 audio/ep5_cut.py && python3 audio/ep5_audio_v2.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = '5'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
import ep5_audio as A

SR = B.SR
# FULL=1: no edit (film time), for the Shorts, which are cut from film time
EDL = ({'segments': [{'from': 0.0, 'to': B.DUR, 'out': 0.0}], 'duration': B.DUR, 'teaser_end': 0.0} if os.environ.get('FULL')
       else json.load(open(os.path.join(B.BUILD, 'cut', 'edl.json'))))
SEGS = EDL['segments']; TEASER = [s for s in SEGS if s.get('teaser')]; MAIN = [s for s in SEGS if not s.get('teaser')]
T0 = EDL['teaser_end']; MAIN_LEN = EDL['duration'] - T0
NM = int((MAIN_LEN + 0.5) * SR)
VOICES = os.environ.get('VOICES', 'narration_v2')  # narration_v3: the original narrator (Kokoro) + the new crew voices
TAG = {'narration_v2': 'v2', 'narration_v3': 'v3'}.get(VOICES, VOICES)
CFG = json.load(open(os.path.join(B.ROOT, f'script/ep5/{VOICES}.json')))

def M(t):
    """film time -> main-body time; for a time inside a removed piece: (next kept start, seconds skipped)"""
    for s in MAIN:
        if s['from'] - 1e-6 <= t < s['to']: return s['out'] - T0 + t - s['from'], 0.0
    for s in MAIN:
        if s['from'] > t: return s['out'] - T0, s['from'] - t
    return None, None

# ---- every Bus now lives in cut time
B.N = NM; A.N = NM
_add = B.Bus.add
def add(self, sig, t, gain=1.0, pan=0.0):
    sig = np.asarray(sig, dtype=np.float64)
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.vstack([sig * l * 1.414, sig * r * 1.414])
    ot, skip = M(t)
    if ot is None: return
    k = int(round(skip * SR))
    if k >= sig.shape[1] - int(0.05 * SR): return
    if k:  # started inside a cut: keep the tail, faded in
        sig = sig[:, k:].copy(); f = min(sig.shape[1], int(0.25 * SR)); sig[:, :f] *= np.linspace(0, 1, f)
    _add(self, sig, ot, gain, 0.0)
B.Bus.add = add

# ---- voices
NARR_FX = ('highpass=f=70,equalizer=f=140:t=q:w=1.0:g=1.5,equalizer=f=350:t=q:w=1.2:g=-1.5,equalizer=f=3000:t=q:w=1.5:g=1.0,'
           'deesser=i=0.3,acompressor=threshold=-21dB:ratio=2.2:attack=15:release=220:makeup=1.5')
if VOICES == 'narration_v3': NARR_FX = A.VOICE_FX  # the original narrator keeps his original (dry) chain
DLG_FX = ('highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-1.0,equalizer=f=3200:t=q:w=1.5:g=1.0,'
          'deesser=i=0.3,acompressor=threshold=-21dB:ratio=2.2:attack=12:release=200:makeup=1.3')

def voices():
    nar, dlg = np.zeros((2, NM)), np.zeros((2, NM)); act = np.zeros(NM)
    nd = os.path.join(B.BUILD, VOICES)
    for L in CFG['lines']:
        ot, skip = M(L['at'])
        if ot is None or skip: print('!! line outside the cut:', L['id']); continue
        src = os.path.join(nd, L['id'] + '.wav'); i = int(round(ot * SR))
        if not L.get('who'):
            x = B.norm(B.ffmpeg_to_48k(src, NARR_FX), 0.8); y = np.vstack([x, x]); bus = nar
        else:
            x = B.norm(B.ffmpeg_to_48k(src, DLG_FX), 0.74 if L['id'] != 'x_log' else 0.68)
            if L.get('ghost'):  # close and soft, a short cold tail (no big echo)
                x = np.concatenate([x * 0.85, np.zeros(int(1.6 * SR))])
                y = np.vstack([x, x]) + B.convolve(np.vstack([x, x]), B.reverb_ir(1.3, 0.02, 3500)) * 0.12
            else:
                y = np.vstack([x, x])
            bus = dlg
        m = min(y.shape[1], NM - i); bus[:, i:i + m] += y[:, :m]
        act[i:i + int((L['dur'] + 0.2) * SR)] = 1
    return nar, dlg, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)

def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()

if __name__ == '__main__':
    print('voices…'); nar, dlg, act = voices()
    print('score…'); mus = A.score()
    print('fx…'); amb = A.fx()
    bed = mus * 0.55 * (1 - 0.3 * act) + amb * 0.8
    vo = nar + dlg
    main = vo + B.sidechain(bed, vo, act, margin_db=11)
    if os.environ.get('FULL'):
        mix = np.tanh(main * 1.1) / 1.1; raw = os.path.join(B.BUILD, f'soundtrack_{TAG}_film_raw.wav'); write(raw, mix)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR),
                        os.path.join(B.BUILD, f'soundtrack_{TAG}_film.wav')], check=True)
        print(f'wrote soundtrack_{TAG}_film.wav'); sys.exit(0)
    # ---- cold open: dialogue + bed (no narrator) cut from the main body, with hits at the cuts
    pieces = []
    for s in TEASER:
        a, _ = M(s['from']); n = int(round((s['to'] - s['from']) * SR)); i = int(round(a * SR))
        p = (dlg + B.sidechain(bed, dlg, act, margin_db=11))[:, i:i + n].copy()
        f = int(0.02 * SR); p[:, :f] *= np.linspace(0, 1, f); p[:, -f:] *= np.linspace(1, 0, f)
        pieces.append(p)
    teaser = np.concatenate(pieces, axis=1)
    TN = int(round(T0 * SR)); teaser = np.pad(teaser, ((0, 0), (0, max(0, TN - teaser.shape[1]))))[:, :TN]
    hit = B.boom(3.5, 34) * 0.5
    teaser[:, :] += 0  # (the helmsman's stinger is already in the bed)
    j = pieces[0].shape[1]; h = np.vstack([B.whoosh(0.5, 300, 2500), B.whoosh(0.5, 300, 2500)]) * 0.12
    teaser[:, max(0, j - h.shape[1]):j] += h[:, :min(h.shape[1], j)]
    mix = np.concatenate([teaser, main], axis=1)
    hb = np.vstack([hit, hit]); k = TN; mix[:, k:k + hb.shape[1]] += hb[:, :mix.shape[1] - k]  # the story starts on a low hit
    L = int(round(EDL['duration'] * SR)); mix = mix[:, :L]
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(1.2 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(B.BUILD, f'soundtrack_{TAG}_raw.wav'); write(raw, mix)
    final = os.path.join(B.BUILD, f'soundtrack_{TAG}.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        ot, skip = M(Ln['at']); i = int(ot * SR); j = i + int(1.5 * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
