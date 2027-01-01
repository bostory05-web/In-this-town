"""An own song for a film, played by real sampled instruments (FluidSynth + MuseScore General / FluidR3, both MIT licence: free for YouTube).
s = Song(bpm, key) ; s.part(kind, t0, bars, prog, ...) ; wav = s.render(path) -> 48 kHz stereo float. Times in seconds."""
import mido, subprocess, os, numpy as np, scipy.io.wavfile as wf
SF = next(p for p in ('/usr/share/sounds/sf3/MuseScore_General_Full.sf3', '/usr/share/sounds/sf2/FluidR3_GM.sf2') if os.path.exists(p))
INS = dict(piano=0, bell=9, glock=9, music=10, nylon=24, steel=25, clean=27, dist=30, over=29, bass=33, pick=34, violin=40, cello=42, trem=44, pizz=45, harp=46, timp=47, str=48, slow=49, choir=52, voice=53, hit=55, trumpet=56, bone=57, horn=60, brass=61, pad=89, warm=89, sweep=95, taiko=116)
MIN = [0, 2, 3, 5, 7, 8, 10]; MAJ = [0, 2, 4, 5, 7, 9, 11]
class Song:
    def __init__(s, bpm=120, key=45, scale=MIN): s.b = 60 / bpm; s.key = key; s.sc = scale; s.ev = []; s.r = np.random.default_rng(3)
    def deg(s, d, base=None): o, i = divmod(d, 7); return (s.key if base is None else base) + 12 * o + s.sc[i]
    def n(s, ins, t, d, m, v=80, hum=.006): s.ev.append((ins, max(0, t + (s.r.uniform(-hum, hum) if hum else 0)), d, int(m), int(np.clip(v + s.r.uniform(-4, 4), 1, 127))))
    def dr(s, t, m, v=100): s.n('drum', t, .2, m, v, .003)
    def chord(s, d): return [d, d + 2, d + 4]
    # ---- layers over a stretch: prog = scale degrees of the bars (0 = home chord)
    def pads(s, t, prog, ins='slow', v=60, oct=1, bar=None):
        L = bar or 4 * s.b
        for i, d in enumerate(prog): [s.n(ins, t + i * L, L * 1.02, s.deg(x) + 12 * oct, v) for x in s.chord(d)]
    def ost(s, t, prog, ins='str', v=78, oct=1, div=2, pat=(0, 0, 4, 0, 2, 0, 4, 2), leg=.55):
        L = 4 * s.b; k = 4 * div
        for i, d in enumerate(prog):
            for j in range(k): s.n(ins, t + i * L + j * L / k, L / k * leg, s.deg(d + pat[j % len(pat)]) + 12 * oct, v + (14 if j % div == 0 else 0))
    def low(s, t, prog, ins='cello', v=84, oct=-1, div=1, leg=.9):
        L = 4 * s.b
        for i, d in enumerate(prog): [s.n(ins, t + i * L + j * L / (4 * div), L / (4 * div) * leg, s.deg(d) + 12 * oct, v + (8 if j == 0 else 0)) for j in range(4 * div)]
    def tune(s, t, notes, ins='violin', v=92, oct=2, leg=.97):
        """notes: (beat, length in beats, degree)"""
        for b, l, d in notes: s.n(ins, t + b * s.b, l * s.b * leg, s.deg(d) + 12 * oct, v)
    def arp(s, t, prog, ins='piano', v=66, oct=1, pat=(0, 2, 4, 7, 4, 2, 4, 2)):
        L = 4 * s.b
        for i, d in enumerate(prog):
            s.n(ins, t + i * L, L, s.deg(d) + 12 * (oct - 1), v)
            for j, x in enumerate(pat): s.n(ins, t + i * L + j * L / len(pat), L / 2, s.deg(d + x) + 12 * oct, v - 8 + (6 if j % 4 == 0 else 0))
    def drums(s, t, bars, kind='epic', v=100):
        for i in range(bars):
            a = t + i * 4 * s.b; q = s.b
            if kind == 'pulse': [s.n('taiko', a + x * q, .4, 45, v * y) for x, y in ((0, 1), (1.5, .6), (2, .85), (3.5, .6))]
            if kind == 'epic':
                [s.n('taiko', a + x * q, .5, 41 + (x % 1 > 0) * 4, v * y) for x, y in ((0, 1.1), (.75, .6), (1.5, .8), (2, 1), (2.75, .6), (3, .8), (3.5, .9))]; s.dr(a, 36, v); s.dr(a + 2 * q, 36, v * .9); s.dr(a + q, 38, v * .6); s.dr(a + 3 * q, 38, v * .75)
                if i % 4 == 0: s.dr(a, 49, v * .85)
            if kind in ('rock', 'half'):
                K = (0, 1.5, 2, 2.75) if kind == 'rock' else (0, .75, 2.5); [s.dr(a + x * q, 36, v) for x in K]; [s.dr(a + x * q, 38, v) for x in ((1, 3) if kind == 'rock' else (2,))]; [s.dr(a + x * q / 2, 42 if kind == 'rock' else 42, v * (.62 if x % 2 else .8)) for x in range(8)]
                if i % 4 == 0: s.dr(a, 49, v)
            if kind == 'trap':
                [s.dr(a + x * q, 36, v) for x in (0, .75, 2.5)]; s.dr(a + 2 * q, 39, v * .9); s.dr(a + 2 * q, 38, v * .7); [s.dr(a + x * q / 4, 42, v * (.7 if x % 2 == 0 else .45)) for x in range(16)]; i % 2 and [s.dr(a + 3.5 * q + x * q / 8, 42, v * .5 + 4 * x) for x in range(4)]
            if kind == 'heart': s.n('taiko', a, .4, 38, v * .8); s.n('taiko', a + .32, .4, 36, v * .6); s.n('taiko', a + 2 * q, .4, 38, v * .8); s.n('taiko', a + 2 * q + .32, .4, 36, v * .6)
    def roll(s, a, b, v0=40, v1=110, m=38):
        T = np.arange(a, b, s.b / 4); [s.dr(t, m, v0 + (v1 - v0) * i / len(T)) for i, t in enumerate(T)]; [s.n('timp', t, .2, s.key - 5, v0 + (v1 - v0) * i / len(T)) for i, t in enumerate(T)]
    def swell(s, a, b, d=0, ins='trem', oct=2): [s.n(ins, a, b - a, s.deg(x) + 12 * oct, 70) for x in s.chord(d)]
    def hit(s, t, d=0, v=112): [s.n(i, t, 1.2, s.deg(d) + o, v) for i, o in (('hit', 12), ('brass', 0), ('timp', 0), ('taiko', -2))]; s.dr(t, 49, v); s.dr(t, 36, v)
    def full(s, t, prog, mel=None, v=1.):
        """the big chorus: strings run, brass and choir hold, drums, tune in octaves"""
        s.ost(t, prog, 'str', 80 * v, 1, 4, (0, 2, 4, 2)); s.pads(t, prog, 'brass', 72 * v, 0); s.pads(t, prog, 'choir', 88 * v, 1); s.pads(t, prog, 'horn', 70 * v, 0); s.low(t, prog, 'cello', 96 * v, -1, 2, .8); s.low(t, prog, 'bass', 92 * v, -1, 1); s.drums(t, len(prog), 'epic', 108 * v)
        if mel: s.tune(t, mel, 'str', 108 * v, 2); s.tune(t, mel, 'trumpet', 82 * v, 1); s.tune(t, mel, 'violin', 100 * v, 3)
    def rock(s, t, prog, mel=None, v=1.):
        L = 4 * s.b
        for i, d in enumerate(prog): [s.n('dist', t + i * L + j * L / 8, L / 8 * .92, s.deg(d) + x, 88 * v + (12 if j in (0, 3, 6) else 0)) for j in range(8) for x in (0, 7, 12)]
        s.low(t, prog, 'pick', 104 * v, -1, 2, .9); s.drums(t, len(prog), 'rock', 112 * v); s.pads(t, prog, 'str', 74 * v, 1)
        if mel: s.tune(t, mel, 'over', 92 * v, 2); s.tune(t, mel, 'str', 92 * v, 2)
    def render(s, path, gain=.55, rev=(.55, .3, .6, .9)):
        L = sorted({e[0] for e in s.ev if e[0] != 'drum'}); al = s.ev; out = []
        for g in range(0, max(1, len(L)), 14): s.ev = [e for e in al if e[0] in L[g:g + 14] or (g == 0 and e[0] == 'drum')]; out.append(s._one(path, gain, rev))
        s.ev = al; n = max(map(len, out)); x = sum(np.pad(o, ((0, n - len(o)), (0, 0))) for o in out); print('song %.1f s, peak %.2f' % (n / 48000, np.abs(x).max())); return x
    def _one(s, path, gain, rev):
        chans = {}; mf = mido.MidiFile(ticks_per_beat=500); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); M = []
        PAN = dict(violin=50, cello=78, str=60, slow=66, brass=72, horn=50, trumpet=74, choir=64, dist=40, over=84, harp=46, bell=80)
        for ins, t, d, m, v in s.ev:
            if ins == 'drum': c = 9
            else:
                if ins not in chans: chans[ins] = [i for i in range(16) if i != 9][len(chans)]; M += [(0, 0, mido.Message('program_change', channel=chans[ins], program=INS[ins])), (0, 0, mido.Message('control_change', channel=chans[ins], control=10, value=PAN.get(ins, 64)))]
                c = chans[ins]
            a = int(t * 1000); M += [(a, 2, mido.Message('note_on', channel=c, note=m, velocity=v)), (a + max(20, int(d * 1000)), 1, mido.Message('note_off', channel=c, note=m))]
        M.sort(key=lambda x: (x[0], x[1])); q = 0
        for a, _, x in M: tr.append(x.copy(time=a - q)); q = a
        mf.save(path + '.mid'); r, dmp, w, l = rev
        subprocess.run(['fluidsynth', '-ni', '-g', str(gain), '-r', '48000', '-o', 'synth.reverb.room-size=%s' % r, '-o', 'synth.reverb.damp=%s' % dmp, '-o', 'synth.reverb.level=%s' % l, '-o', 'synth.chorus.active=0', '-o', 'synth.polyphony=600', '-T', 'wav', '-O', 'float', '-F', path, SF, path + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sr, x = wf.read(path); x = x.astype('f4'); return x
