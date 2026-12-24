#!/usr/bin/env python3
"""Short "In This Town: The Empty Chair": soundtrack. A polite dinner waltz: five plucked notes in every bar, always one note more than the bar needs. When Grandma sits down the waltz stops dead.
Her tune is a child's skipping song on a music box, hidden in the waltz from the first bar. After the lights go out, the waltz goes on with one voice missing."""
import os; os.environ['EP'] = 'chair'
from town_audio import *
SITS, OFF, BACK, DO, DR, TURN, LAST, BLK = Wd('c1', 7) - .05, Wd('e1', 4) - .02, S('e2') - .1, Wd('e5', 3) - .05, Wd('d3b', 7) - .25, Wd('f4', 2) - .1, E('f4', .95), .32; C1, C2, C3 = Wd('e1', 5) - .1, Wd('e1', 7) - .1, Wd('e1', 8) - .1
# D minor, 3/4
WZ = [(38, 57, 62, 65), (38, 57, 62, 65), (33, 55, 61, 64), (33, 55, 61, 64), (31, 58, 62, 67), (38, 57, 62, 65), (33, 57, 61, 67), (38, 57, 62, 65)]
SKIP = [(74, .5), (74, .5), (71, 1), (74, .5), (76, .5), (74, 1), (71, 1), (None, 1), (74, .5), (74, .5), (71, 1), (76, .5), (74, .5), (71, 1), (69, 2)]  # the skipping song (calling thirds)
MEL = [(69, 2), (74, 1), (72, 1), (70, 1), (69, 1), (67, 2), (70, 1), (69, 3), (70, 2), (74, 1), (69, 2), (65, 1), (64, 1), (65, 1), (67, 1), (62, 3)]
def waltz(m, t0, b, gain, frm=0, bars=8, end=99., extra=True, inst=None):
    for r in range(bars):
        c = WZ[(frm + r) % 8]
        for j in range(3):
            t = t0 + (r * 3 + j) * b
            if t >= end: return
            if j == 0: m.add(pluck_bass(hz(c[0]), .6), t, gain * 1.5)
            else: [m.add((inst or pizz)(hz(k), .4), t + .005 * q, gain * .7) for q, k in enumerate(c[1:3 + (j == 2)])]
        t = t0 + (r * 3 + 2.5) * b
        if extra and t < end: m.add(celesta(hz(c[3] + 12), .9), t, gain * .32)  # the one too many
def tune(m, T, t0, b, gain, inst=celesta, frm=0, beats=24, oct_=0, end=99., v=1.6):
    p = 0
    for k, l in T:
        if frm <= p < frm + beats and k is not None and t0 + (p - frm) * b < end: m.add(inst(hz(k + oct_), max(1.0, l * b * v)), t0 + (p - frm) * b, gain)
        p += l
def low(P, t0, t1, notes, gain=.12, bright=900, att=.35, rel=.3): bow(P, t0, t1, notes, gain, att=min(att, (t1 - t0) * .4), rel=min(rel, (t1 - t0) * .4), bright=bright)
def score(m, P):
    s = lambda i, o=-.12: S(i) + o
    # dinner
    A, Z = .04, s('b1'); b = (Z - A) / 24; waltz(m, A, b, .15, 0, 8, Z); tune(P, MEL, A, b, .12, felt, 0, 24, 0, Z); low(P, A, Z, (38, 50, 57), .08); m.add(boom(2.2, 38), Wd('a1', 5) - .1, .26); m.add(celesta(hz(81), 2), Wd('a1', 5) - .05, .07)
    A, Z = s('b1'), s('b3'); b = (Z - A) / 24; waltz(m, A, b, .15, 0, 8, Z); tune(P, MEL, A, b, .13, pizz, 0, 24, 0, Z); tune(m, MEL, A, b, .03, celesta, 0, 24, 12, Z)
    for i in range(5): m.add(celesta(hz((74, 77, 81, 86, 85)[i]), 1.4), Wd('b1b', 2) + i * .11, .075 + .02 * (i == 4))
    # clues: hers, very small
    A, Z = s('b3'), s('b4'); low(P, A, Z, (41, 53, 60, 65), .11, 1500); tune(m, SKIP, A + .2, .30, .055, celesta, 0, 8, 12, Z)
    A, Z = s('b4'), s('b5'); b = (Z - A) / 12; waltz(m, A, b, .14, 0, 4, Z); tune(m, SKIP, Wd('b4', 6) + .1, .30, .045, celesta, 0, 6, 12, Z)
    A, Z = s('b5'), s('b6'); b = (Z - A) / 12; waltz(m, A, b, .14, 4, 4, Z); tune(P, MEL, A, b, .11, felt, 12, 12, 0, Z); tune(m, SKIP, A + .5, .30, .04, celesta, 0, 5, 12, Z)
    A, Z = s('b6'), s('c1'); low(P, A, Z, (38, 50, 57, 62), .13, 700); tune(m, SKIP, A + .25, .36, .07, celesta, 0, 8, 0, Z)
    # Grandma: major, and then nothing
    A, Z = s('c1'), SITS + .08; b = .36; [m.add(pluck_bass(hz((41, 36)[r % 2]), .5), A + r * 3 * b, .2) for r in range(4) if A + r * 3 * b < Z]; [[m.add(pizz(hz(k), .4), A + (r * 3 + j) * b, .10) for k in ((57, 60, 65), (58, 60, 64))[r % 2]] for r in range(4) for j in (1, 2) if A + (r * 3 + j) * b < Z]; tune(m, [(77, 1), (76, 1), (77, 1), (81, 2), (77, 1), (74, 1), (72, 1), (70, 1)], A, b, .10, celesta, 0, 12, 0, Z); low(P, A, Z, (41, 53, 57, 60), .08, 1500, rel=.02); cut(m, SITS + .10, .02); cut(P, SITS + .10, .02)
    m.add(boom(3.0, 32), SITS + .12, .42); A, Z = s('c1b'), s('c2'); low(P, A + .3, Z, (38, 39), .07, 600, att=1); m.add(celesta(hz(93), 1.6), A + .8 + .3, .04)
    A, Z = s('c2'), s('c3'); low(P, A, Z, (34, 46, 53, 58), .14, 800); m.add(strings([hz(k) for k in (74, 75)], Z - A, att=1.4, rel=.2, bright=1500), A, .06); P.add(felt(hz(50), 3), Wd('c2', 2), .16)
    A, Z = s('c3'), s('c4'); [m.add(pizz(hz(k), .5), S('c3') + .15 + i * .42, .17) for i, k in enumerate((62, 65, 69, 74)) if S('c3') + .15 + i * .42 < Wd('c3', 3) - .05]; m.add(felt(hz(77), 2), Wd('c3', 3), .15); low(P, A, Z, (38, 50), .10, 700)
    A, Z = s('c4'), s('c4b'); low(P, A, Z, (39, 51, 58, 63), .15, 1000, att=.1); m.add(boom(2.8, 33), Wd('c4', 1), .36); tune(m, SKIP, Wd('c4', 3), .26, .08, celesta, 0, 4, 12, Z)
    A, Z = s('c4b'), s('d1'); low(P, A, Z, (38, 50, 57), .11, 700); [m.add(pluck_bass(hz(38), .5), A + .3 + i * .8, .16) for i in range(int((Z - A - .3) / .8) + 1)]; m.add(strings([hz(k) for k in (68, 69)], Z - A - 1, att=1.2, rel=.3, bright=1300), A + 1, .06)
    # she
    A, Z = s('d1'), s('d2'); low(P, A, Wd('d1', 4) - .1, (31, 43, 55, 58), .12, 800); low(P, Wd('d1', 4) - .1, Z, (33, 45, 57, 61, 64), .15, 1500, att=.1); m.add(boom(3.0, 33), Wd('d1', 4) + .05, .38); tune(m, SKIP, Wd('d1', 4) + .1, .30, .11, celesta, 0, 6, 12, Z)
    A, Z = s('d2'), s('d4'); b = (Z - A) / 30; tune(m, SKIP * 2, A, b * 1.25, .11, celesta, 0, 40, 12, Z)
    for r in range(10): c = (41, 36, 38, 34)[r % 4]; m.add(pluck_bass(hz(c), .6), A + r * 3 * b, .2); [[m.add(pizz(hz(k), .4), A + (r * 3 + j) * b, .09) for k in {41: (57, 60, 65), 36: (55, 60, 64), 38: (57, 62, 65), 34: (58, 62, 65)}[c]] for j in (1, 2)]
    [low(P, A + i * (Z - A) / 4, A + (i + 1) * (Z - A) / 4 + .1, c, .12, 1500) for i, c in enumerate(((41, 53, 57, 60, 65), (36, 48, 55, 60, 64), (38, 50, 57, 62, 65), (34, 46, 58, 62, 65)))]; cut(m, Z - .05, .1)
    A, Z = s('d4'), s('d5'); low(P, A, Z, (31, 43, 55, 58, 62), .15, 900, att=.15); m.add(boom(3.0, 31), Wd('d4', 1), .38); P.add(felt(hz(62), 3), Wd('d4', 3), .15); P.add(felt(hz(58), 3.4), Wd('d4', 7), .15)
    A, Z = s('d5'), s('d6'); low(P, A, Z, (32, 44, 56, 59, 62), .13, 900); m.add(strings([hz(k) for k in (74, 75, 80)], Z - A, att=2.0, rel=.3, bright=1700), A, .07); [m.add(celesta(hz(k), 1.6), Wd('d5', 6) + i * .42, .06) for i, k in enumerate((86, 86, 83))]
    A, Z = s('d6'), s('e1'); low(P, A, Z, (33, 45, 52, 57), .13, 800); tune(m, SKIP, A + .4, .44, .09, celesta, 0, 6, 12, Z); m.add(celesta(hz(73 + 12), 2.4), Wd('d6', 10), .08)
    # the lights
    A = s('e1'); low(P, A, OFF, (33, 45, 57, 58), .13, 1000, rel=.03); cut(P, OFF, .02); cut(m, OFF, .02); m.add(boom(3.2, 30), OFF + .02, .50); low(P, OFF + .3, BACK - .05, (26 + 12, 39), .09, 500, att=1.2, rel=.03)
    for t, k in ((C1 + .1, 74), (C2 + .1, 74), (C3 + .1, 71)): m.add(celesta(hz(k), 2.4), t, .13); m.add(boom(1.6, 40), t, .24)
    cut(P, BACK - .03, .02); cut(m, BACK - .03, .02)
    # and the waltz again, one voice short
    A, Z = BACK, s('e4'); b = (Z - A) / 15; waltz(m, A, b, .16, 0, 5, Z, extra=False); tune(P, MEL, A, b, .12, felt, 0, 15, 0, Wd('e3', 1) - .1); low(P, Wd('e3', 1) - .1, Z, (38, 50, 57, 58), .13, 900); m.add(boom(2.8, 34), Wd('e3', 5), .34)
    A, Z = s('e4'), s('e5'); low(P, A, Wd('e4', 5) - .1, (31, 43, 58, 62, 67), .16, 1700, att=.1); low(P, Wd('e4', 5) - .1, Z, (33, 45, 57, 61), .11, 800); [m.add(pizz(hz(k), .5), Wd('e4', 8) + .35 + i * .3, .12) for i, k in enumerate((69, 65, 62))]
    A, Z = s('e5'), DO; [m.add(pluck(hz((50, 57, 62, 65)[i % 4]), .25), A + i * .16, .12) for i in range(int((Z - A) / .16))]; low(P, A, Z, (38, 50, 57, 62), .13, 1500, rel=.03); m.add(boom(3.0, 32), DO + .05, .42); A, Z = DO, s('f1'); low(P, A + .1, Z, (34, 46, 53, 62), .14, 800); P.add(felt(hz(65), 3), Wd('e5', 4) + .1, .14); P.add(felt(hz(62), 3), Wd('e5', 9), .15); P.add(felt(hz(57), 3.4), Wd('e5', 13), .15); tune(m, SKIP, Wd('e5', 9) + .1, .42, .05, celesta, 0, 5, 12, Z)
    # two chairs
    A, Z = s('f1'), s('f3'); b = (Z - A) / 24; waltz(m, A, b, .12, 0, 8, Z, extra=False, inst=lambda f, d: felt(f, 1.0) * .7); tune(P, MEL, A, b, .15, felt, 0, 24, 0, Z); low(P, A, (A + Z) / 2, (38, 50, 57, 62), .12); low(P, (A + Z) / 2, Z, (33, 45, 57, 61, 64), .12)
    # go back to the start
    A = s('f3') + .45; b = (S('b1') - .16) / 24; waltz(m, A, b, .15, 0, 4, s('f4')); tune(P, MEL, A, b, .12, felt, 0, 12, 0, s('f4')); low(P, A, s('f4') - .05, (38, 50, 57), .08)
    A = s('f4'); low(P, A, TURN + .1, (33, 45, 57, 61), .13, 1000); low(P, TURN + .05, LAST, (32, 44, 56, 59, 62, 65), .17, 1700, att=.6, rel=.02); m.add(strings([hz(k) for k in (74, 75, 80, 83)], LAST - TURN, att=1.3, rel=.02, bright=2600, trem=7), TURN, .15); m.add(boom(3, 31), TURN + .5, .38); tune(m, SKIP, Wd('f4', 5), .32, .10, celesta, 0, 6, 12, LAST - .05)
    cut(P, LAST, .02); cut(m, LAST, .02); m.add(boom(3.0, 29), LAST, .50); m.add(celesta(hz(86), 2.6), LAST + BLK + .12, .13); m.add(celesta(hz(83), 2.6), LAST + BLK + .55, .12); low(P, LAST + BLK + .05, DUR - .05, (38, 50, 57, 58), .13, 700, att=.2, rel=.5)
# ---- the things -----------------------------------------------------------------------------------------------------------------------------------------------------
def clink(k=0): return lay(bell(hz(97 + k), .22) * .5, knock(2300 + 160 * k) * .5)
def scrape(): return bp(noise(int(.16 * SR)), 2600, 6800) * np.hanning(int(.16 * SR)) * .8
def dinner(a, t0, t1, g, n=5):  # n people eating: forks on plates
    t, i = t0, 0
    while t < t1 - .1: put(a, clink(i * 3 % 5) if i % 3 else scrape(), t, g * (.7 + .5 * rng.random())); t += .55 * 5 / (n * 1.6) * (.7 + .6 * rng.random()); i += 1
def chair_(): return lay(creak(.4, 12, 22, 300), bp(noise(int(.35 * SR)), 500, 2600) * np.hanning(int(.35 * SR)) * .5, thump(140, .1) * .5)
def buzz(d): n = int(d * SR); t = t_axis(n); return bp(signal.sawtooth(2 * np.pi * 100 * t), 300, 2400) * (.6 + .4 * (noise1(t * 23) > 0)) * np.clip(np.minimum(t, d - t) / .03, 0, 1)
def switch(): return lay(clack(1500), knock(2400) * .5)
def water_(d): n = int(d * SR); t = t_axis(n); return bp(noise(n), 900, 5200) * np.clip(np.minimum(t, d - t) / .15, 0, 1)
def laugh(f=250): n = int(.17 * SR); t = t_axis(n); q = np.cumsum(np.interp(t, (0, .17), (f * 1.35, f))) / SR; x = signal.sawtooth(2 * np.pi * q); return (bp(x, 500, 1100) + bp(x, 1100, 2400) * .7 + bp(noise(n), 900, 2600) * .15) * env(n, [(0, 0), (.02, 1), (.09, .6), (.17, 0)])
def claps(a, t0, t1, g, every=.25):
    t = t0
    while t < t1: put(a, bp(noise(int(.04 * SR)), 900, 3600) * np.exp(-t_axis(int(.04 * SR)) * 90), t, g); t += every
def hb(a, t0, t1, g, e=.82):
    t = t0
    while t < t1: put(a, heart(), t, g); t += e
def fx(a):
    dinner(a, .15, Wd('a1', 5) - .2, .24); put(a, gulp_(), .9, .12); put(a, chair_(), Wd('a1', 5) - .1, .44); put(a, creak(.5, 7, 13, 280), Wd('a1', 7), .24); dinner(a, Wd('a1', 6), S('a2') - .1, .14)
    put(a, pop(420), S('a2') + .15, .34); put(a, clink(2), S('a2') + .55, .24); put(a, scrape(), S('a2') + 1.0, .24); B = Wd('a2b', 5) - .05; put(a, swish(.3), B, .34); put(a, lay(knock(700), rustle(.15)), B + .28, .40); put(a, pop(300), B + .5, .20)
    A = S('a3') - .1; put(a, creak(.3, 12, 20, 330), A + .3, .24); put(a, lay(thump(150, .14), knock(800) * .8), A + .5, .80); put(a, gasp_(), A + .58, .26); put(a, swish(.25), Wd('a3', 5) + .1, .24); put(a, hiss(.5) * .6, Wd('a3', 5) + .35, .24); N = Wd('a3', 10); put(a, whoosh(.5, 300, 2400), N - .3, .34); dinner(a, N, S('b1') - .1, .20)
    for t, k in ((Wd('b1', 2), 0), (Wd('b1', 3), 1), (Wd('b1', 5), 2), (Wd('b1', 7), 3)): put(a, swish(.2), t - .15, .24)
    put(a, laugh(255), Wd('b1', 2) + .1, .16); put(a, laugh(120), Wd('b1', 3) + .1, .22); put(a, crunch_(), Wd('b1', 5) + .15, .34); put(a, giggle(1.1), Wd('b1', 7) + .1, .24); put(a, whoosh(.45, 300, 2400), S('b1b') - .25, .30)
    for i in range(5): put(a, clink(i), Wd('b1b', 2) + i * .11, .44 + .16 * (i == 4))
    put(a, lay(poof_() * .4, thump(180, .09), bp(noise(int(.12 * SR)), 400, 1800) * np.hanning(int(.12 * SR))), S('b2') + .85, .50); put(a, clink(1), S('b2') + 1.0, .34); dinner(a, S('b2') + .1, S('b3') - .2, .10)
    A = S('b3') - .1; [put(a, bird(), A + d, .16) for d in (.1, .7, 1.5)]; put(a, lay(clink(4), clink(2)), Wd('b3', 5), .50); put(a, gasp_(), Wd('b3', 5) + .1, .24); put(a, squeak(), Wd('b3', 5) + .2, .16)
    A = S('b4') - .1; put(a, rustle(.35), A + .05, .34); feet(a, A + .3, 0, .6, Wd('b4', 6), .4, .20, 130); put(a, creak(.4, 9, 16, 260), Wd('b4', 6), .24); [put(a, tick_(900), Wd('b4', 7) + i * .4, .16) for i in range(3)]
    put(a, lay(knock(1100), clink(3)), S('b5') + .1, .40); put(a, gasp_(), Wd('b5', 5) - .1, .24); put(a, gulp_(), S('b5') + .7, .16); W0 = Wd('b5', 6); put(a, still_(S('b6') - W0 + .1), W0 - .1, .16); put(a, clink(0), W0 + .3, .20); put(a, swish(.4), Wd('b5', 11), .24)
    A, Z = S('b6') - .1, S('c1') - .12; put(a, water_(Z - A), A, .24); [put(a, clink(i * 2 % 5), A + .35 + i * .55, .40) for i in range(int((Z - A) / .55))]; put(a, squeak(), A + 1.0, .20); put(a, squeak(), A + 1.7, .18); put(a, creak(.5, 6, 11, 240), A + .2, .20)
    # Grandma
    A = S('c1') - .1; put(a, doorknock(.8), A - .28, .34); put(a, lay(clack(1100), creak(.6, 14, 28, 320)), A + .02, .50); put(a, jingle(), A + .3, .20); [put(a, step(150), A + .2 + i * .36, .24) for i in range(5)]; put(a, giggle(1.2), A + .4, .24); put(a, laugh(230), A + .5, .20); put(a, laugh(220), A + .7, .18); put(a, bird(), A + .9, .10)
    put(a, chair_(), SITS - .3, .34); put(a, lay(creak(.35, 16, 30, 300), stomp(120)), SITS + .1, .95); dinner(a, Wd('c1', 5), SITS, .24); cut(a, SITS + .75, .04)
    A = S('c1b') - .1; put(a, lay(knock(2600) * .5, pop(900) * .4), A + 1.1 - .02, .44); [put(a, knock(2400) * .5, A + d, g) for d, g in ((1.39, .24), (1.6, .16), (1.74, .10))]; put(a, gulp_(), A + 1.9, .34)
    A, Z = S('c2') - .1, S('c3') - .1; hb(a, A, Z, .34); put(a, buzz(.35), Wd('c2', 2), .20); put(a, gasp_(), A + .1, .24); put(a, breath(), Wd('c2', 3), .24)
    [put(a, lay(swish(.16), tick_(1300)), S('c3') + .15 + i * .42, .34) for i in range(4) if S('c3') + .15 + i * .42 < Wd('c3', 3) - .05]; put(a, knock(900), Wd('c3', 3), .30); dinner(a, S('c3'), S('c4') - .1, .14)
    A, Z = S('c4') - .1, S('c4b') - .1; t, i = A + .1, 0
    while t < Z: put(a, clink(i % 6), t, .40); t += .19; i += 1
    put(a, whoosh(.6, 300, 2000), Wd('c4', 1) - .2, .34); hb(a, S('c4b'), S('d1') - .1, .34); put(a, rattle(6, .5, 1900, 3200), S('c4b') + .5, .20); put(a, gulp_(), Wd('c4b', 6), .20); put(a, whoosh(.7, 300, 1800), Wd('c4b', 9), .24)
    # she
    put(a, rustle(.3), S('d1') + .1, .30); put(a, swish(.3), S('d1') + .15, .24); put(a, gasp_(), Wd('d1', 6) + .3, .30); put(a, giggle(1.3), Wd('d1', 7) + .35, .44); [put(a, laugh(300 - 8 * i), S('d2') + .05 + i * .15, .34) for i in range(5)]; put(a, giggle(1.3), S('d2') + .5, .30)
    for q in (S('d3') - .12, Wd('d3', 5) - .12, Wd('d3', 7) - .12): put(a, back(.4), q - .2, .34)
    dinner(a, S('d3'), Wd('d3', 5) - .1, .20, 6); claps(a, Wd('d3', 5), Wd('d3', 7) - .15, .34, .39); put(a, giggle(1.4), Wd('d3', 5) + .1, .24); B = Wd('d3', 8) + .12; put(a, bp(noise(int(.3 * SR)), 300, 2600) * env(int(.3 * SR), [(0, 0), (.03, 1), (.3, 0)]), B - .05, .60); claps(a, B + .2, S('d3b') - .1, .34); put(a, giggle(1.4), B + .25, .24)
    put(a, swish(.3) * .6 + 0 * swish(.3), DR - .4, .20); put(a, scrape(), DR - .3, .34); [put(a, gulp_(), DR + .3 + i * .19, .44) for i in range(3)]; put(a, lay(knock(1100), clink(2)), DR + 1.0, .34); put(a, giggle(1.3), DR + 1.2, .30)
    A, Z = S('d4') - .1, S('d5') - .1; put(a, buzz(Z - A), A, .13); hb(a, A, Z, .30); put(a, sob(.5, 270), Wd('d4', 3) + .3, .24); A, Z = S('d5') - .1, S('d6') - .1; put(a, buzz(Z - A), A, .10); put(a, whisper_(.35), S('d5') + .3, .20); put(a, breath(), Wd('d5', 5), .24); put(a, whisper_(.3), Wd('d5', 6) + .1, .20); hb(a, A, Z, .30, .7)
    A, Z = S('d6') - .1, OFF; put(a, creak(.7, 6, 11, 240), A + .1, .34); put(a, rustle(.25), Wd('d6', 5), .24); put(a, hiss(.6) * .7, Wd('d6', 10) + .1, .44); put(a, buzz(OFF - S('e1') + .1), S('e1') - .1, .19)
    # the lights
    put(a, switch(), OFF, .95); put(a, hum_(1.0, 70, 32), OFF + .02, .34); put(a, gasp_(), OFF + .1, .34); put(a, breath(), C1 + .3, .24); put(a, creak(.4, 9, 15, 260), C1 + .15, .40); [put(a, thump(230, .06), C2 - .2 + i * .09, .30) for i in range(2)]; put(a, giggle(1.3), C2 + .15, .34); put(a, lay(rattle(5, .3, 1900, 3600), clink(3)), C3 + .28, .60); put(a, chair_(), C3 - .02, .44)
    put(a, lay(switch(), hum_(.4, 60, 120) * .5), BACK, .70); t, i = BACK + .2, 0
    while t < Wd('e3', 3): put(a, clink(i % 5), t, .34); t += .21; i += 1
    put(a, creak(.8, 6, 10, 250), Wd('e3', 3), .44); put(a, gasp_(), Wd('e3', 5), .34); hb(a, Wd('e3', 5), Wd('e4', 5), .34, .6); put(a, chair_(), S('e4') - .1, .30); put(a, swish(.25), Wd('e4', 5) + .4, .20); put(a, knock(700), Wd('e4', 8) + .3, .30); dinner(a, Wd('e4', 5), S('e5') - .1, .14, 4)
    t = S('e5') - .05
    while t < DO - .1: put(a, stomp(180), t, .50); t += .17
    put(a, lay(clack(1000), slam(.5) * .6), DO + .02, .85); put(a, creak(.8, 10, 20, 300), DO + .1, .34); put(a, rattle(4, .4, 700, 1600), DO + .45, .24); put(a, squeak(), DO + .8, .16); put(a, squeak(), DO + 1.6, .14); put(a, rustle(.4), Wd('e5', 9) + .1, .34); put(a, sob(.45, 400), Wd('e5', 13) + .3, .16)
    # two chairs
    dinner(a, S('f1'), S('f2') - .1, .20, 3); put(a, creak(.6, 6, 11, 280), Wd('f1', 4), .34); put(a, swish(.3), S('f2') + .4, .24); put(a, lay(knock(700), rustle(.15)), S('f2') + .85, .34); put(a, gulp_(), S('f2') + 1.3, .24)
    A = S('f3') - .12; put(a, back(.8), A - .3, .60); put(a, rattle(16, .55, 900, 3200), A - .05, .34); dinner(a, A + .5, S('f4') - .2, .24)
    put(a, creak(1.0, 6, 14, 230), TURN, .60); hb(a, S('f4'), LAST - .1, .40, .6); put(a, rustle(.3), Wd('f4', 5), .24); put(a, hiss(.5) * .6, E('f4', .2), .34); put(a, switch(), LAST, .95); put(a, lay(switch(), hum_(.4, 60, 120) * .5), LAST + BLK, .70); put(a, giggle(1.35), LAST + BLK + .35, .60); put(a, creak(.7, 6, 10, 250), LAST + BLK + .9, .30)
main(score, fx)
