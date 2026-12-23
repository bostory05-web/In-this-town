#!/usr/bin/env python3
"""Short "In This Town: The Candle": soundtrack. A lullaby for two voices: hers low (a felt piano, one octave down), his high (a music box). Scene by scene hers loses notes and his never does.
On "her light went out" the low voice stops for good; the music box goes on alone, and at the end the same low voice is there again: his."""
import os; os.environ['EP'] = 'candle'
from town_audio import *
OUT, PF = Wd('a1', 10) + .06, Wd('e1', 5) - .02; LAST = E('f4', .28)
# F major, 3/4: the tune (two bars a phrase) and its bass
TUNE = [(69, 1), (72, 1), (77, 1), (76, 2), (72, 1), (74, 1), (72, 1), (70, 1), (69, 3), (67, 1), (70, 1), (74, 1), (72, 2), (69, 1), (67, 1), (69, 1), (64, 1), (65, 3)]
CH = [(41, 57, 60, 65), (36, 55, 60, 64), (34, 58, 62, 65), (41, 57, 60, 65), (43, 55, 58, 62), (41, 57, 60, 65), (36, 55, 58, 64), (41, 57, 60, 65)]
CMIN = [(38, 57, 62, 65), (36, 55, 60, 64), (34, 58, 62, 65), (33, 57, 60, 65), (31, 55, 58, 62), (38, 57, 62, 65), (33, 57, 61, 64), (38, 57, 62, 65)]
def his(m, t0, b, gain, frm=0, bars=8, end=99., inst=celesta, up=12):  # the music box
    p = 0
    for k, l in TUNE:
        if frm * 3 <= p < (frm + bars) * 3 and t0 + (p - frm * 3) * b < end: m.add(inst(hz(k + up), max(1.4, l * b * 1.6)), t0 + (p - frm * 3) * b, gain)
        p += l
def hers(m, C, t0, b, gain, frm=0, bars=8, end=99., keep=1.0):  # the low voice; keep = how many of her notes are left
    for r in range(bars):
        c = C[(frm + r) % 8]
        for j, k in enumerate((c[0] + 12, c[1], c[2])):
            t = t0 + (r * 3 + j) * b
            if t < end and ((r * 3 + j) * 7919 % 97) / 97 < keep: m.add(felt(hz(k), max(1.5, b * (3 - j))), t, gain * (1.25 if j == 0 else .8))
def pads(P, C, t0, t1, gain, frm=0, bars=2, bright=1200):
    L = (t1 - t0) / bars
    for r in range(bars): c = C[(frm + r) % 8]; bow(P, t0 + r * L, t0 + (r + 1) * L + .1, [c[0] + 12, *c[1:]], gain, att=min(.6, L * .4), rel=min(.5, L * .4), bright=bright)
def both(m, P, A, Z, bars, frm=0, C=CH, h=.16, l=.10, keep=1.0, pad=.07, inst=celesta):
    b = (Z - A) / (bars * 3); his(m, A, b, h, frm, bars, Z, inst); hers(P, C, A, b, l, frm, bars, Z, keep); pad and pads(P, C, A, Z, pad, frm, bars)
def score(m, P):
    s = lambda i, o=-.12: S(i) + o
    # the rule: five notes for five candles; the last one falls
    t = .08; bow(P, .02, OUT - .05, (38, 50, 57, 62), .13, att=.3, rel=.15, bright=1100)
    for i, k in enumerate((69, 72, 74, 77, 81)): m.add(celesta(hz(k + 12), 1.8), .12 + i * (OUT - .5) / 4.4, .085)
    m.add(boom(2.6, 36), OUT, .42); bow(P, OUT, s('a2'), (34, 46, 53, 62), .13, att=.15, rel=.3, bright=700); m.add(celesta(hz(74), 2.2), OUT + .75, .06)
    both(m, P, s('a2'), s('a3'), 4, 0, h=.075, l=.15, keep=1.0)
    A, Z = s('a3'), s('a4'); bow(P, A, Wd('a3', 4) - .1, (38, 50, 57, 62), .12, att=.3, rel=.2, bright=900); bow(P, Wd('a3', 4) - .1, Z, (34, 46, 58, 62), .14, att=.12, rel=.3, bright=900); P.add(felt(hz(65), 3), A + .3, .13); P.add(felt(hz(62), 3), Wd('a3', 4), .15); m.add(celesta(hz(86), 2), Wd('a3', 7), .07)
    A, Z = s('a4'), s('a4b'); b = (Z - A) / 18  # tiptoe
    for r in range(6):
        c = CMIN[r]; m.add(pluck_bass(hz(c[0]), .5), A + r * 3 * b, .20); [m.add(pizz(hz(k), .4), A + (r * 3 + j) * b, .10) for j in (1, 2) for k in c[1:3]]
    his(m, A, b, .05, 0, 6, Z)
    A, Z = s('a4b'), s('b1'); both(m, P, A, Z, 2, 4, h=.07, l=.12, keep=.95)
    # every night, every morning
    A, Z = s('b1'), s('b2'); bow(P, A, Z, (38, 50, 57, 62), .12, att=.4, rel=.3, bright=800); m.add(celesta(hz(81), 2), A + .3, .06); m.add(celesta(hz(77), 2), A + 1.1, .06)
    both(m, P, s('b2'), s('b2b'), 2, 0, h=.09, l=.12, keep=.85); both(m, P, s('b2b'), s('b3'), 2, 2, h=.085, l=.11, keep=.8)
    A, Z = s('b3'), s('b4'); both(m, P, A, Z, 4, 0, h=.10, l=.13, keep=.8, pad=.09)
    for q in (s('b3'), Wd('b3', 3) - .12, Wd('b3', 6) - .12): m.add(shimmer(), q, .05)
    A, Z = s('b4'), s('c1'); b = (Z - A) / 12
    for r in range(4): c = CH[r]; m.add(pluck_bass(hz(c[0]), .5), A + r * 3 * b, .20); [m.add(pizz(hz(k), .4), A + (r * 3 + j) * b, .10) for j in (1, 2) for k in c[1:3]]
    his(m, A, b, .055, 4, 4, Z)
    # her fingers: the minor chords come in, her voice loses notes
    both(m, P, s('c1'), s('c3'), 4, 0, CMIN, h=.055, l=.13, keep=.65); A, Z = s('c3'), s('c3b'); bow(P, A, Z, (38, 50, 57, 62), .11, att=.4, rel=.3, bright=900)
    for i, (t, k) in enumerate(((A + .1, 62), (Wd('c3', 3), 65), (Wd('c3', 5), 64), (Wd('c3', 7), 61))): P.add(felt(hz(k), 2.6), t, .14); m.add(pizz(hz(k + 12), .4), t + .3, .09)
    both(m, P, s('c3b'), s('c4'), 3, 4, CMIN, h=.045, l=.14, keep=.5); A, Z = s('c4'), s('d1'); bow(P, A, Z, (34, 46, 53, 62), .13, att=.4, rel=.3, bright=800); P.add(felt(hz(65), 3), A + .3, .13); P.add(felt(hz(62), 3.4), Wd('c4', 7), .13)
    # that night
    A, Z = s('d1'), s('d2'); bow(P, A, Z, (38, 50, 57), .11, att=.5, rel=.3, bright=700); m.add(celesta(hz(81), 2.4), A + .5, .05)
    A, Z = s('d2'), s('d3'); m.add(strings([hz(k) for k in (62, 65, 69, 76)], Z - A, att=.8, rel=.4, bright=1500), A, .12); bow(P, A, Z, (34, 46, 53), .13, att=.3, rel=.3, bright=900); m.add(boom(2.4, 34), Wd('d2', 1), .28)
    for i in range(3): m.add(celesta(hz((89, 86, 84)[i]), 1.6), Wd('d2', 8) + i * .42, .07)
    A, Z = s('d3'), s('d3b'); bow(P, A, Z, (31, 43, 55, 58), .13, att=.3, rel=.3, bright=800); P.add(felt(hz(62), 3), A + .2, .15); P.add(felt(hz(58), 3.4), Wd('d3', 3), .15)
    A, Z = s('d3b'), s('d4'); bow(P, A, Z, (33, 45, 57, 61, 64), .15, att=.5, rel=.08, bright=1300); P.add(felt(hz(69), 3), Wd('d3b', 3), .15); P.add(felt(hz(64), 3), Wd('d3b', 6), .15)
    A, Z = s('d4'), Wd('d4', 9) - .14; m.add(boom(2.8, 33), A + .1, .40); bow(P, A, (A + Z) / 2, (38, 50, 57, 62, 65), .18, att=.06, rel=.3, bright=1900); bow(P, (A + Z) / 2, Z, (34, 46, 58, 62, 65), .17, att=.3, rel=.3, bright=1700)
    b = (Z - A) / 6; [P.add(felt(hz(k), 2), A + i * b, .16) for i, k in enumerate((74, 72, 70, 69, 67, 65))]; A, Z = Z, s('d5'); bow(P, A, Z, (31, 43, 55, 58, 62), .14, att=.2, rel=.5, bright=1000); P.add(felt(hz(62), 3.2), Wd('d4', 11), .15); P.add(felt(hz(58), 3.2), Wd('d4', 13), .14)
    both(m, P, s('d5'), s('d6'), 2, 0, h=.06, l=.17, keep=.8, pad=.10); both(m, P, s('d6'), s('e1', -.35), 4, 4, h=.075, l=.18, keep=.7, pad=.13)
    # her light
    A = s('e1', -.3); bow(P, A, PF + .3, (38, 50, 57, 62), .13, att=.4, rel=.5, bright=800); P.add(felt(hz(57), 3), A + .3, .16); P.add(felt(hz(50), 3.6), Wd('e1', 3), .16); cut(P, PF + 1.0, .5); m.add(celesta(hz(81), 2.8), Wd('e1', 6), .10); m.add(celesta(hz(77), 2.8), Wd('e1', 7) + .1, .09)
    # thirty years: the music box alone, then the strings under it
    A, Z = s('e2'), Wd('e2', 5) - .12; b = (Z - A) / 9; his(m, A, b, .11, 0, 3, Z); A, Z = Z, s('e3'); b = (Z - A) / 9; his(m, A, b, .10, 3, 3, Z); pads(P, CMIN, A, Z, .10, 3, 2)
    A, Z = s('e3'), Wd('e3', 8) - .12; b = (Z - A) / 12; his(m, A, b, .10, 0, 4, Z); his(P, A, b, .13, 0, 4, Z, felt, 0); pads(P, CH, A, Z, .15, 0, 4, 1700)
    A, Z = Z, s('f1', -.2); b = (Z - A) / 12; his(m, A, b, .09, 4, 4, Z); [[m.add(pizz(hz(k), .4), A + (r * 3 + j) * b, .09) for j in (1, 2) for k in CH[4 + r][1:3]] for r in range(3)]; bow(P, A, Wd('e3', 15) - .1, (41, 53, 57, 60, 65), .13, att=.3, rel=.4, bright=1500); bow(P, Wd('e3', 15) - .1, Z, (38, 50, 57, 62), .12, att=.2, rel=.4, bright=800); P.add(felt(hz(57), 3), Wd('e3', 17), .13)
    # the low voice again: it is his now
    both(m, P, s('f1', -.2), s('f2'), 4, 0, h=.08, l=.12, keep=.9); both(m, P, s('f2'), s('f3'), 3, 4, h=.10, l=.15, keep=.9, pad=.09)
    A, Z = s('f3'), s('f4'); both(m, P, A, Z, 3, 0, CMIN, h=.055, l=.14, keep=.7); A, Z = Z, LAST; bow(P, A, Z + .1, (34, 46, 58, 62, 65), .13, att=.3, rel=.3, bright=1300); P.add(felt(hz(65), 3), Wd('f4', 1), .16); P.add(felt(hz(64), 3), Wd('f4', 3), .15); P.add(felt(hz(62), 3), Wd('f4', 5), .16)
    A, Z = LAST, DUR - .1; bow(P, A, A + 1.15, (33, 45, 57, 61, 64), .13, att=.3, rel=.2, bright=1000); bow(P, A + 1.1, Z, (38, 50, 57, 62, 69), .17, att=.15, rel=.8, bright=1700); m.add(boom(2.8, 36), A + 1.25, .34)
    b = max(.3, (Z - A - 1.2) / 6); [m.add(celesta(hz(k + 12), 2.4), A + 1.25 + i * b, .09) for i, k in enumerate((69, 72, 77))]; P.add(felt(hz(50), 4), A + 1.25, .20); P.add(felt(hz(62), 4), A + 1.25 + 3 * b, .15)
# ---- the things --------------------------------------------------------------------------------------------------------------------------------------------------
def puff_(): n = int(.3 * SR); return bp(noise(n), 300, 2600) * env(n, [(0, 0), (.03, 1), (.3, 0)])  # a flame that goes out
def fizz(d=1.0): n = int(d * SR); return bp(noise(n), 2500, 7500) * env(n, [(0, 0), (.02, .5), (d, 0)])
def pour_(d): n = int(d * SR); t = t_axis(n); return lay(bp(noise(n), 600, 3200) * np.clip(np.minimum(t, d - t) / .1, 0, 1) * .5, *[(drip(700 + 700 * rng.random()) * .8, d * rng.random()) for _ in range(int(d * 14))])
def crackle_(a, t0, t1, g):
    t = t0
    while t < t1 - .7: put(a, flame(.7), t, g); t += .52
def waves(a, t0, t1, g): put(a, lp(noise(int((t1 - t0) * SR)), 900) * np.clip(np.minimum(t_axis(int((t1 - t0) * SR)), 1) / .3, 0, 1), t0, g)
def gust(d=.9): n = int(d * SR); return bp(noise(n), 250, 1500) * np.hanning(n)
def snowstep(f=150): n = int(.2 * SR); return flat(lay(thump(f * .7, .1) * .6, bp(noise(n), 900, 4200) * env(n, [(0, 0), (.02, .5), (.07, 1), (.2, 0)])), 1.4)
def laugh(f=250): n = int(.17 * SR); t = t_axis(n); q = np.cumsum(np.interp(t, (0, .17), (f * 1.35, f))) / SR; x = signal.sawtooth(2 * np.pi * q); return (bp(x, 500, 1100) + bp(x, 1100, 2400) * .7 + bp(noise(n), 900, 2600) * .15) * env(n, [(0, 0), (.02, 1), (.09, .6), (.17, 0)])
def claps(a, t0, t1, g, every=.25):
    t = t0
    while t < t1: [put(a, bp(noise(int(.04 * SR)), 900, 3600) * np.exp(-t_axis(int(.04 * SR)) * 90), t + .02 * rng.random(), g * (.7 + .5 * rng.random())) for _ in range(3)]; t += every
def fx(a):
    street = lambda t0, t1, g=.03: bed(a, t0, t1, 'town', g)
    # the row
    street(0, OUT + .2); crackle_(a, 0, OUT, .14)
    for i in range(4): put(a, swish(.22), .1 + i * (OUT - .4) / 4, .13)
    put(a, puff_(), OUT - .06, .70); put(a, poof_(), OUT, .85); put(a, fizz(.9), OUT + .1, .22); put(a, rattle(5, .3, 1300, 2600), OUT + .33, .30); put(a, thump(140, .12), OUT + .46, .44); put(a, thump(150, .08), OUT + .78, .20); put(a, gasp_(), OUT + .12, .20)
    # hers and mine
    put(a, lay(thump(150, .12), knock(700) * .6), S('a2') + .38, .44); crackle_(a, S('a2'), S('a3') - .2, .12); put(a, gasp_(), S('a2') + .55, .20); put(a, lay(drip(1500), bell(hz(100), .4) * .3), Wd('a2', 11), .30); put(a, sigh_(), Wd('a2', 11) + .3, .16)
    put(a, rustle(.35), S('a2b') - .05, .22); put(a, pop(620), Wd('a2b', 7) - .02, .50); put(a, giggle(1.1), Wd('a2b', 7) + .1, .30)
    # the doctor, the window, the glass bell, the feather
    put(a, knock(1500), S('a3') + .05, .34); put(a, knock(1650), S('a3') + .3, .26); put(a, tick_(1700), Wd('a3', 4) - .02, .16); put(a, gasp_(), Wd('a3', 4) + .1, .20); put(a, bird(), S('a3') + .5, .10); ticks(a, S('a3'), S('a4') - .1, .10, .5)
    G = Wd('a4', 3) + .02; put(a, gust(1.2), S('a4') - .15, .44); put(a, flaps(5, .6) * .5, S('a4') + .1, .20); put(a, rustle(.6), S('a4'), .24); put(a, swish(.22), G - .04, .44); put(a, lay(thump(130, .16), clack(1000) * .6), G + .2, .80)
    R = Wd('a4', 5) - .12
    for i in range(6): put(a, knock(480 + 60 * (i % 2)) * .7, R + .12 + i * .27, .24)
    for i in range(4): put(a, bell(hz(98 + i % 2), .18) * .6, R + .2 + i * .33, .13)
    N = Wd('a4', 8) - .12; put(a, swish(.4) * .5, N + .05, .16); [put(a, gasp_() * (.6 + .2 * i), N + .1 + i * .18, .24 + .05 * i) for i in range(2)]; put(a, squeak(), N + .42, .30); put(a, squeak(), N + .72, .26); put(a, sigh_(), N + 1.15, .34)
    A, Z = S('a4b') - .1, S('b1') - .1; street(A, Z, .02); put(a, giggle(1.2), A + .2, .20); put(a, giggle(1.0), A + 1.3, .18); put(a, bark(440), A + .5, .20); put(a, bark(450), A + 1.7, .18); [put(a, thump(210, .08), A + .1 + i * 1.2, .24) for i in range(3)]; [put(a, squeak(), Wd('a4b', 5) + .1 + i * .3, .12) for i in range(3)]
    # night and morning
    A, Z = S('b1') - .1, S('b2') - .1; bed(a, A, Z, 'dusk', .03); put(a, breath(), A + .3, .16); put(a, rustle(.4), A + .9, .16); crackle_(a, A, Z, .10); put(a, hum_(1.6, 208, 196), A + .4, .13)
    J = Wd('b2', 4) - .05; [put(a, bird(), S('b2') + d, .16) for d in (.05, .5, 1.3)]; put(a, lay(boing(230, .4) * .5, rustle(.3)), J, .44); put(a, gasp_(), J + .05, .20)
    put(a, scratch(.2), S('b2b') + .15, .30); put(a, scratch(.2), Wd('b2b', 3), .34); put(a, tick_(1500), Wd('b2b', 4), .24); put(a, pop(420), Wd('b2b', 6), .16)
    A = S('b3') - .1; put(a, still_(Wd('b3', 3) - A), A, .10); put(a, snowstep(170), A + .12, .34); put(a, snowstep(150), A + .5, .34); put(a, giggle(1.2), A + .4, .24); A = Wd('b3', 3) - .1; street(A, Wd('b3', 6) - .1); put(a, bird(), A + .1, .18); put(a, bird(), A + .6, .16); put(a, rustle(.4), A + .2, .12)
    A = Wd('b3', 6) - .1; put(a, puff_(), Wd('b3', 8) + .25, .60); put(a, fizz(.6), Wd('b3', 8) + .35, .16); claps(a, Wd('b3', 8) + .4, S('b4') - .1, .30); put(a, giggle(1.1), Wd('b3', 8) + .5, .20)
    for i, t in enumerate((S('b4') + .1, Wd('b4', 2), Wd('b4', 4))): put(a, lay(knock(1500 - 200 * i), swish(.2) * .5), t, .44); put(a, squeak(), t + .16, .16)
    put(a, gasp_(), Wd('b4', 6) - .1, .34); put(a, pop(300), Wd('b4', 10) - .02, .26)
    # her fingers
    put(a, pour_(1.55), S('c1') + .1, .34); put(a, spoon(), S('c1') + 1.9, .24); put(a, rustle(.3), S('c2') + .1, .44); put(a, swish(.22), S('c2') + .12, .24); put(a, laugh(255), Wd('c2', 4) + .5, .18); put(a, laugh(245), Wd('c2', 4) + .68, .15)
    C = Wd('c3', 4) - .05; put(a, squeak(), S('c3') + .15, .16); put(a, rustle(.2), S('c3') + .5, .16); put(a, lay(spoon(), knock(900)), C + .25, .26); [put(a, crunch_(), C + .4 + i * .45, .34) for i in range(4)]
    for i in range(3): put(a, creak(.5, 9, 18, 250), S('c3b') - .05 + i * .75, .40); put(a, thump(140, .1), S('c3b') + .1 + i * .75, .24)
    put(a, breath(), S('c3b') + .6, .28); put(a, breath(), Wd('c3b', 5) + .5, .24); put(a, sigh_(), Wd('c3b', 10), .20); put(a, swish(.3), S('c4') + .1, .16); put(a, tick_(700), Wd('c4', 7), .24); ticks(a, S('c4'), S('d1') - .1, .10, .5)
    # that night
    A = S('d1') - .1; put(a, still_(S('e1') - .3 - A), A, .07); ticks(a, A, S('d2') - .1, .16, .5); put(a, breath(), A + .3, .18); put(a, creak(.6, 7, 14, 230), Wd('d1', 5), .30)
    put(a, rustle(.3), S('d2') + .1, .24); put(a, gasp_(), Wd('d2', 3), .20); crackle_(a, S('d2'), S('d4') - .2, .14)
    t, i = Wd('d2', 6), 0
    while t < S('d3') - .15: put(a, drip(1300 + 250 * (i % 3)), t, .40 if t > Wd('d2', 8) - .2 else .20); t += .24; i += 1
    put(a, flame(.7), S('d3') + .2, .24); put(a, puff_(), Wd('d3', 3), .13); put(a, rustle(.3), S('d3b') + .1, .24); put(a, gasp_(), Wd('d3b', 3), .34); hb(a, S('d3b') + .4, S('d4') - .1, .26)
    put(a, sob(.5, 420), Wd('d4', 2) + .32, .34); put(a, rustle(.4), Wd('d4', 4), .30); [put(a, drip(1300 + 250 * (i % 3)), Wd('d4', 7) + i * .22, .30) for i in range(4)]; put(a, sob(.45, 400), Wd('d4', 8) + .25, .24); [put(a, drip(1000 + 200 * (i % 2)), Wd('d4', 9) + i * .28, .36) for i in range(6)]; put(a, fizz(.7), Wd('d4', 12), .16)
    put(a, rustle(.4), Wd('d5', 4), .34); put(a, sob(.4, 420), S('d5') + 1.0, .16); put(a, breath(), S('d6') + .2, .14); put(a, sob(.35, 300), Wd('d6', 10) + .35, .20)
    # her light
    put(a, still_(S('e2') - S('e1') + .2), S('e1') - .3, .12); put(a, flame(.6), PF - .7, .24); put(a, puff_(), PF - .06, .80); put(a, fizz(1.2), PF + .05, .20); put(a, sob(.5, 420), PF + .55, .24)
    for q in (S('e2') - .12, Wd('e2', 1) - .12, Wd('e2', 3) - .12): put(a, whoosh(.35, 400, 3000), q - .15, .34); put(a, tick_(1200), q + .02, .30)
    A = Wd('e2', 5) - .1; crackle_(a, A, S('e3') - .2, .16); put(a, breath(), A + .8, .24)
    A, Z = S('e3') - .1, Wd('e3', 4) - .1; waves(a, A, Z, .16); put(a, gull(), A + .25, .16); put(a, gasp_(), A + .3, .20); A, Z = Z, Wd('e3', 8) - .1; put(a, cricket(Z - A), A, .05); [put(a, laugh(270 - 6 * i), A + .45 + i * .16, .30) for i in range(3)]; put(a, tick_(1900), A + .2, .10)
    A, Z = Z, S('f1') - .25; claps(a, A + .1, Wd('e3', 14), .30, .31); street(A, Z); put(a, bell(hz(81), 1.2), A + .1, .20); put(a, bell(hz(77), 1.2), A + .5, .18); put(a, swish(.35), A + .6, .16); put(a, giggle(.9), A + .7, .14); put(a, creak(.5, 9, 16, 300), Wd('e3', 17), .16); put(a, gust(1.2), Wd('e3', 15), .20)
    # a tiny candle
    put(a, coo_(), S('f1') + .5, .24); put(a, coo_(), Wd('f1', 5), .22); crackle_(a, S('f1'), S('f2') - .2, .10); put(a, sigh_(), Wd('f1', 9) + .3, .20)
    [put(a, thump(210, .07), S('f2') + .1 + i * .45, .24) for i in range(6)]; put(a, giggle(1.2), S('f2') + .3, .30); claps(a, S('f2') + .1, Wd('f2', 3) - .1, .20); put(a, gasp_(), Wd('f2', 3), .30); put(a, squeak(), Wd('f2', 4), .14); put(a, shimmer(), Wd('f2', 8), .20)
    put(a, rustle(.3), S('f3') + .3, .24); put(a, spoon(), S('f3') + .1, .14); put(a, rustle(.3), S('f4') + .1, .44); put(a, swish(.22), S('f4') + .12, .24); put(a, laugh(125), Wd('f4', 5) + .45, .16); put(a, laugh(120), Wd('f4', 5) + .63, .14)
    put(a, squeak(), LAST + .25, .16); put(a, rustle(.2), LAST + .5, .14); put(a, gasp_(), LAST + 1.12, .50); crackle_(a, LAST, DUR - .3, .16); hb(a, LAST + 1.3, DUR - .5, .26)
def coo_(): n = int(.42 * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, .15, .42), (520, 640, 470)) * (1 + .012 * np.sin(2 * np.pi * 6 * t))) / SR) * np.hanning(n) * .7
def hb(a, t0, t1, g):
    t = t0
    while t < t1: put(a, heart(), t, g); t += .82
main(score, fx)
