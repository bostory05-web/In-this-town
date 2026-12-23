#!/usr/bin/env python3
"""Short "In This Town: The Last Call": soundtrack. Two notes, again and again, like a telephone nobody picks up: high, alone. All film long nothing answers them. When somebody takes his hand,
the low strings answer, and the little waltz that Dad hummed in the truck comes back in a major key."""
import os; os.environ['EP'] = 'call'
from town_audio import *
UPK, RNG, SLID, QT = Wd('d1', 7) + .02, Wd('d2', 6) - .04, Wd('e3', 10) + .12, Wd('f5', 5) - .08; END = E('g4', .12); GH = Wd('g1', 1)
MIN = [(69, 2), (65, 1), (64, 2), (62, 1), (60, 2), (65, 1), (64, 3), (69, 2), (72, 1), (70, 2), (67, 1), (65, 2), (64, 1), (62, 3)]; CMIN = [(38, 57, 62, 65), (34, 58, 62, 65), (41, 57, 60, 65), (33, 57, 61, 64), (38, 57, 62, 65), (31, 58, 62, 67), (33, 57, 61, 64), (38, 57, 62, 65)]
MAJ = [(72, 2), (69, 1), (67, 2), (65, 1), (65, 2), (69, 1), (67, 3), (72, 2), (74, 1), (72, 2), (69, 1), (67, 2), (64, 1), (65, 3)]; CMAJ = [(41, 57, 60, 65), (36, 55, 60, 64), (38, 57, 62, 65), (34, 58, 62, 65), (41, 57, 60, 65), (34, 58, 62, 65), (36, 58, 60, 64), (41, 57, 60, 65)]
def tune(m, T, t0, b, gain, inst=felt, frm=0, bars=8, oct_=0, end=99., v=2.0):
    p = 0
    for k, l in T:
        if frm * 3 <= p < (frm + bars) * 3 and t0 + (p - frm * 3) * b < end: m.add(inst(hz(k + oct_), max(1.3, l * b * v)), t0 + (p - frm * 3) * b, gain)
        p += l
def waltz(m, C, t0, b, gain, frm=0, bars=8, end=99., lo=None, hi=None):
    lo = lo or (lambda f, d: felt(f, d)); hi = hi or (lambda f, d: pizz(f, .4))
    for r in range(bars):
        c = C[(frm + r) % 8]
        for j in range(3):
            t = t0 + (r * 3 + j) * b
            if t >= end: return
            if j == 0: m.add(lo(hz(c[0] + (12 if c[0] < 36 else 0)), b * 3), t, gain * 1.2)
            else: [m.add(hi(hz(k), b * 1.4), t + .006 * q, gain * .55) for q, k in enumerate(c[1:])]
def two(m, t, g=.06, a=81, b=81, inst=celesta): m.add(inst(hz(a), 1.6), t, g); m.add(inst(hz(b), 1.8), t + .24, g * .9)  # the ring that nobody answers
def pads(P, C, t0, t1, gain, frm=0, bars=2, bright=1200):
    L = (t1 - t0) / bars
    for r in range(bars): c = C[(frm + r) % 8]; bow(P, t0 + r * L, t0 + (r + 1) * L + .1, [c[0] + 12, *c[1:]], gain, att=min(.6, L * .4), rel=min(.5, L * .4), bright=bright)
def score(m, P):
    A, Z = .05, S('a3') - .1; two(m, .25, .08); two(m, 1.35, .07); two(m, S('a2') + .1, .07); two(m, Wd('a2', 5) - .05, .08, 81, 77); bow(P, A, S('a2'), (38, 50, 57, 62), .13, att=.4, rel=.3, bright=1000); bow(P, S('a2') - .1, Z, (34, 50, 58, 62), .12, att=.4, rel=.3, bright=1000); m.add(boom(2.4, 38), .06, .30); m.add(boom(2.2, 36), Wd('a2', 5) - .03, .26)
    # the funny callers: a tiptoe waltz
    A, Z = S('a3') - .1, S('b1') - .2; b = (Z - A) / 24; waltz(m, CMIN, A, b, .15, 0, 8, Z, lo=lambda f, d: pluck_bass(f, .5)); tune(P, MIN, A, b, .12, pizz, 0, 8, 0, Z); tune(m, MIN, A, b, .035, celesta, 0, 8, 12, Z)
    # Dad
    A, Z = S('b1') - .15, Wd('b1', 6) - .1; b = (Z - A) / 6; waltz(m, CMAJ, A, b, .15, 0, 2, Z); tune(P, MAJ, A, b, .17, felt, 0, 2, 0, Z); pads(P, CMAJ, A, Z, .10, 0, 2, 1600)
    A, Z = Z, S('b1b') - .1; bow(P, A, Z, (38, 50, 57, 60), .13, att=.4, rel=.3, bright=800); [m.add(celesta(hz(k), 2.2), A + .25 + i * .5, .05) for i, k in enumerate((81, 77, 74))]
    A, Z = Z, S('b2') - .1; bow(P, A, Z, (34, 46, 53, 62), .14, att=.3, rel=.5, bright=700); m.add(boom(2.8, 34), A + .05, .36); P.add(felt(hz(62), 3.4), Wd('b1b', 4) - .05, .15); P.add(felt(hz(58), 3.4), Wd('b1b', 7), .14); P.add(felt(hz(57), 3.4), Wd('b1b', 10), .13)
    # he waits: the two notes, and a clock
    t, i = S('b2') + .1, 0
    while t < S('c1') - .7: two(m, t, .055, *((81, 81) if i % 3 else (81, 77))); t += 1.32; i += 1
    for (a, z), c in zip(((S('b2') - .1, S('b3') - .1), (S('b3') - .1, Wd('b3', 2) - .1), (Wd('b3', 2) - .1, Wd('b3', 4) - .1), (Wd('b3', 4) - .1, S('b3b') - .1), (S('b3b') - .1, S('c1') - .1)), ((50, 57, 62, 65), (46, 58, 62, 65), (43, 55, 58, 62), (45, 57, 61, 64), (38, 50, 57, 65))): bow(P, a, z + .05, c, .11, att=.35, rel=.3, bright=1000); P.add(felt(hz(c[-1] + 12), 2.6), a + .1, .12)
    # nobody looks: the slow tune
    A, Z = S('c1') - .1, S('c4') - .15; b = (Z - A) / 18; tune(P, MIN, A, b, .15, felt, 0, 6, 0, Z); waltz(m, CMIN, A, b, .085, 0, 6, Z, hi=lambda f, d: felt(f, d)); pads(P, CMIN, A, Z, .085, 0, 6)
    A, Z = Z, S('c5') - .1; bow(P, A, Z, (45, 57, 61, 64), .13, att=.4, rel=.3, bright=900); P.add(felt(hz(65), 3), A + .3, .14); P.add(felt(hz(64), 3), Wd('c4', 5), .14); two(m, A + .55, .045)
    A, Z = Z, S('c6') - .1; bow(P, A, Z, (38, 50, 57, 62), .11, att=.4, rel=.3, bright=1000); two(m, A + .3, .05); two(m, Wd('c5', 4), .05, 81, 77); m.add(boom(2.4, 36), Wd('c5', 7) - .04, .26)
    A, Z = Z, S('d1') - .1; b = (Z - A) / 9; tune(P, MIN, A, b, .14, felt, 4, 3, 0, Z); pads(P, CMIN, A, Z, .10, 4, 3, 1000)
    # he picks it up
    A, Z = Z, RNG - .02; bow(P, A, Z, (45, 57, 62), .12, att=.8, rel=.03, bright=1000); m.add(strings([hz(k) for k in (57, 62, 69)], Z - UPK, att=1.0, rel=.03, bright=1700, trem=8), UPK, .16); m.add(boom(2.6, 34), RNG, .40)
    A, Z = S('d3') - .15, S('d4') - .1; bow(P, A, Z, (34, 46, 53, 62, 65), .13, att=.4, rel=.2, bright=1300); P.add(felt(hz(74), 3), Wd('d3', 2), .16); P.add(felt(hz(72), 3), Wd('d3', 3), .15); P.add(felt(hz(70), 3), Wd('d3', 4), .15)
    A, Z = Z, S('e1') - .3; bow(P, A, Wd('d4', 5) - .1, (31, 43, 55, 58, 62), .15, att=.12, rel=.3, bright=1300); bow(P, Wd('d4', 5) - .1, Z, (33, 45, 57, 61, 64), .15, att=.4, rel=.35, bright=1500); m.add(boom(2.6, 33), Wd('d4', 1) + .30, .40); P.add(felt(hz(69), 3), Wd('d4', 7), .16); P.add(felt(hz(73), 3), Wd('d4', 8), .15)
    # the truck: Dad's waltz, from far away
    A, Z = S('e1') - .2, S('e3') - .1; b = (Z - A) / 12; tune(P, MAJ, A, b, .11, celesta, 0, 4, 0, Z); tune(P, MAJ, A, b, .12, felt, 0, 4, 0, Z); waltz(m, CMAJ, A, b, .10, 0, 4, Z, hi=lambda f, d: felt(f, d)); pads(P, CMAJ, A, Z, .08, 0, 4, 1500)
    A, Z = Z, S('f1') - .3; b = .52; tune(P, MAJ, A, b, .10, celesta, 4, 4, 0, SLID); bow(P, A, SLID + .1, (34, 46, 53, 58), .13, att=.5, rel=.6, bright=900); m.add(strings([hz(k) for k in (62, 65, 69, 74)], Z - SLID + .5, att=.9, rel=.5, bright=2600), SLID, .15)
    # one minute: everything
    A, Z = S('f1') - .1, S('f4') - .1; b = (Z - A) / 24; tune(P, MIN, A, b, .17, felt, 0, 8, 0, Z); tune(m, MIN, A, b, .04, celesta, 0, 8, 12, Z); waltz(m, CMIN, A, b, .11, 0, 8, Z, hi=lambda f, d: felt(f, d)); pads(P, CMIN, A, Z, .13, 0, 8, 1500)
    A, Z = Z, S('f5') - .1; bow(P, A, (A + Z) / 2, (34, 46, 58, 62, 65), .16, att=.3, rel=.3, bright=1700); bow(P, (A + Z) / 2, Z, (33, 45, 57, 61, 64, 69), .17, att=.3, rel=.3, bright=1900); P.add(felt(hz(77), 3), Wd('f4', 2), .17); P.add(felt(hz(76), 3), Wd('f4', 4), .16); P.add(felt(hz(74), 3), Wd('f4', 6), .17); P.add(felt(hz(73), 3), Wd('f4', 8), .16)
    bow(P, Z, QT, (38, 50, 57), .11, att=.3, rel=.05, bright=700); cut(P, QT, .04); cut(m, QT, .04)
    # the answer
    two(m, QT + .75, .06); A, Z = GH - .1, S('g2') - .1; bow(P, A, Z, (41, 48, 53, 57), .17, att=.35, rel=.4, bright=1100); P.add(felt(hz(65), 3), Wd('g1', 4), .15); P.add(felt(hz(69), 3), Wd('g1', 7), .16)
    A, Z2 = Z, END; b = (Z2 - A) / 15; tune(P, MAJ, A, b, .16, felt, 0, 5, 0, Z2); waltz(m, CMAJ, A, b, .10, 0, 5, Z2, hi=lambda f, d: felt(f, d)); pads(P, CMAJ, A, Z2, .13, 0, 5, 1500)
    b = max(.3, (DUR - Z2 - .5) / 9); tune(P, MAJ, Z2, b, .19, felt, 5, 3, 0); tune(m, MAJ, Z2, b, .055, celesta, 5, 3, 12); waltz(m, CMAJ, Z2, b, .12, 5, 3, DUR - .6, hi=lambda f, d: felt(f, d)); pads(P, CMAJ, Z2, DUR - .1, .16, 5, 3, 1900); two(m, DUR - .95, .06, 84, 77)
# ---- the things ------------------------------------------------------------------------------------------------------------------------------------------------
def snowstep(f=150):  # a boot in dry snow: a dull thud, a squeaky crunch
    n = int(.2 * SR); return flat(lay(thump(f * .7, .1) * .6, bp(noise(n), 900, 4200) * env(n, [(0, 0), (.02, .5), (.07, 1), (.2, 0)])), 1.4)
def murmur(k=5, f=170):  # a small voice in the receiver: no words
    L = []
    for i in range(k): d = .09 + .07 * rng.random(); n = int(d * SR); t = t_axis(n); q = f * (1 + .25 * (rng.random() - .5)); L.append((bp(signal.sawtooth(2 * np.pi * q * t) * np.hanning(n), 500, 2600), i * .15 + .03 * rng.random()))
    return lay(*L)
def coin(): return lay(bell(hz(105), .35), (bell(hz(108), .3) * .7, .04), (knock(3200) * .6, 0), (rattle(5, .4, 2200, 4600) * .5, .12))
def lift_(): return lay(clack(1500) * .8, (bell(hz(88), .5) * .35, .02), (rattle(4, .22, 1200, 2600) * .3, .03))
def mobile(d=.62): n = int(d * SR); t = t_axis(n); return flat(lay(lp(signal.square(2 * np.pi * 158 * t), 900) * np.clip(np.minimum(t, d - t) / .02, 0, 1) * .55, *[(bell(hz(k), .3) * .8, .1 * i) for i, k in enumerate((88, 93, 88, 95, 93))]), 1.5)
def tone_(d=.22): n = int(d * SR); t = t_axis(n); return (np.sin(2 * np.pi * 425 * t) + .4 * np.sin(2 * np.pi * 850 * t)) * np.clip(np.minimum(t, d - t) / .008, 0, 1)
def flick(): return lay(knock(2600) * .6, bp(noise(int(.05 * SR)), 2500, 7000) * .5)  # a bulb that jumps
def fx(a):
    W = lambda t0, t1, g=.10: put(a, still_(t1 - t0), t0, g)
    W(0, Wd('a3', 5) - .1, .13); W(S('a4') - .1, Wd('a4', 6) - .1); W(Wd('a4b', 5) - .1, S('b1') - .1); W(S('b1') - .1, S('b2') - .1, .13); W(S('c5') - .1, S('c6') - .1, .13); W(S('e1') - .2, SLID + .5, .13); W(S('g1') - .4, DUR, .07)
    # the line in front of the phone box
    for t in (.17, .25, .33): put(a, flick(), t, .34)
    for i, (d, f) in enumerate(((.62, 150), (.80, 170), (.92, 140), (1.04, 190), (1.18, 150), (1.34, 160))): put(a, snowstep(f), d, .34 - .03 * i)
    put(a, murmur(4, 120), .9, .10); put(a, coin(), S('a2') - .12 + .50, .62); put(a, lay(clack(1100), thump(190, .1) * .4), S('a2') + .72, .34); put(a, flick(), Wd('a2', 5) - .02, .34); put(a, flick(), Wd('a2', 6), .40); put(a, hum_(1.2, 118, 118), Wd('a2', 3), .10)
    put(a, murmur(6, 150), S('a3') + .1, .14); put(a, rustle(.2), S('a3') + .4, .12); G = Wd('a3', 8) - .05; put(a, lay(poof_(), rustle(.3)), G, .60); put(a, gasp_(), G + .08, .16); put(a, rustle(.35), G + .25, .24); put(a, bubble_(), Wd('a3', 5), .08)
    put(a, ring(1), S('a4') - .02, .16); put(a, murmur(4, 105), S('a4') + .75, .14); T = Wd('a4', 6) - .12; put(a, murmur(9, 115), T + .1, .14); put(a, whine(.5), T + .55, .30); put(a, bark(460) * .6, T + 1.35, .34)
    for i in range(9): put(a, thump(150, .06), T + .1 + i * .185, .10)
    put(a, ring(2), S('a4b') - .15, .34); sc = Wd('a4b', 4) - .05; put(a, lay(murmur(7, 210), swish(.2)), sc, .34); put(a, gasp_(), sc + .06, .20); put(a, drip(900), sc + .22, .16)
    for i in range(6): put(a, laugh(120 - 3 * i), Wd('a4b', 5) - .02 + i * .33, .34 - .03 * i)
    for i in range(4): put(a, knock(500), Wd('a4b', 7) + .15 + i * .33, .16)
    # the plow
    A, Z = S('b1') - .14, Wd('b1', 6) - .14; n = Z - A; put(a, flat(lay(motor(n, 52, 64), bp(noise(int(n * SR)), 300, 2400) * .35), 1.3), A, .30); put(a, horn_(), A + .5, .30); put(a, giggle(1.2), A + .85, .20); put(a, bird(), A + .2, .10)
    A, Z = Z, S('b1b') - .14; n = Z - A; put(a, flat(lay(motor(n, 62, 44), bp(noise(int(n * SR)), 250, 2000) * .4), 1.3) * np.linspace(1, .18, int(n * SR))[:len(flat(lay(motor(n, 62, 44), bp(noise(int(n * SR)), 250, 2000) * .4), 1.3))], A, .44)
    A = S('b1b') - .14
    for i in range(3): put(a, tone([(0, 720), (.22, 940)], .26, (1, .3)) if i % 2 == 0 else tone([(0, 940), (.22, 720)], .26, (1, .3)), A + .15 + i * .3, .12)
    for i in range(3): put(a, snowstep(130), A + .2 + i * .5, .34)
    put(a, creak(.6, 8, 16, 220), A + .7, .30); T = Wd('b1b', 4) - .12; put(a, creak(.7, 7, 14, 260), T - .05, .26); put(a, rustle(.25), T + .5, .20); put(a, rustle(.2), T + 1.35, .20); put(a, gasp_(), T + .7, .22); put(a, sob(.45, 330), T + 1.1, .16)
    # the chair by the telephone
    T = S('b2'); put(a, stomp(190), T + .05, .20); put(a, lay(creak(.4, 12, 22, 300), thump(150, .1)), T + .42, .34)
    for t in (S('b3') - .1, Wd('b3', 2) - .1, Wd('b3', 4) - .1): put(a, lay(clack(1400), swish(.25) * .6), t, .40)
    ticks(a, S('b2') + .7, S('c1') - .2, .15, .5); feet(a, S('b3') - .05, 0, 1.1, Wd('b3', 2) - .15, .41, .12, 260); feet(a, Wd('b3', 2) - .05, 0, 1.0, Wd('b3', 4) - .15, .5, .14, 160); put(a, still_(3.2), S('b3b') - .1, .08); put(a, sigh_(), S('b3b') + .4, .10)
    # nobody looks
    feet(a, S('c1') - .1, 0, .85, Wd('c1', 6) - .1, .5, .22, 160); put(a, spoon(), S('c1') + .3, .14); put(a, rustle(.3), Wd('c1', 6) + .05, .26); put(a, breath(), Wd('c1', 6) + .1, .24); feet(a, Wd('c1', 6) + .75, 0, .75, S('c2') - .1, .5, .18, 160)
    J = Wd('c2', 3) + .05; bubble(a, S('c2') - .1, S('c2b') - .1, .06); feet(a, S('c2') - .1, 0, .8, J, .3, .20, 260); put(a, lay(creak(.35, 12, 24, 330), stomp(210)), J + .28, .44); put(a, swish(.25), J, .20)
    put(a, whisper_(.9), S('c2b') + .1, .16); K2 = Wd('c2b', 6); put(a, still_(1.2), K2 - .1, .16); put(a, rattle(9, .5, 1700, 2600), K2, .20); put(a, rustle(.5), Wd('c2b', 8), .40)
    put(a, lay(spoon(), knock(900)), S('c3') + .04, .30); put(a, lay(spoon(), knock(950)), S('c3') + .62, .44); put(a, sigh_(), S('c3') + 1.2, .14)
    for i in range(6): put(a, drip(1300 + 200 * (i % 3)), S('c4') + .15 + i * .31, .20)
    put(a, sob(.5, 300), S('c4') + .7, .24); put(a, flame(1.6)[:int(1.6 * SR)] if not isinstance(flame(1.6), tuple) else drip(), S('c4'), .06)
    T = S('c5') - .12; feet(a, T + .1, 0, 1.05, S('c6') - .2, .55, .24, 130); put(a, bark(440), T + .3, .30); put(a, bark(420), T + 1.0, .30); put(a, bark(450), T + 1.7, .26); put(a, rattle(8, .5, 1700, 2600), T + .8, .14)
    T = Wd('c6', 9) - .15; put(a, rustle(.4), S('c6') + .1, .20); put(a, rattle(8, .5, 1700, 2600), S('c6') + .9, .14); put(a, rustle(.3), T - .1, .22); put(a, clack(1700), T + .30, .50); put(a, clack(1800), T + .85, .44); put(a, hum_(1.8, 98, 104), T + .35, .20)
    # the call
    put(a, still_(UPK - S('d1')), S('d1') - .1, .06); ticks(a, S('d1'), UPK - .1, .16, .5); put(a, lift_(), UPK, .70); put(a, tone_(RNG - UPK - 1.0 if RNG - UPK > 1.3 else .3), UPK + .35, .16)
    put(a, mobile(.8), RNG, .80); put(a, gasp_(), RNG + .22, .30); put(a, spoon(), RNG + .20, .34); put(a, mobile(.5), RNG + 1.02, .40); put(a, lift_() * .6, S('d3') - .1, .24)
    heartbeat_(a, S('d3'), S('d4') - .1, .24); F = Wd('d4', 1); put(a, lay(stomp(110), stomp(140), rattle(5, .3, 600, 1500) * .5), F + .32, .85); put(a, gasp_(), F + .02, .34); put(a, sob(.6, 330), F + .75, .34); put(a, sob(.5, 350), Wd('d4', 8) + .3, .30)
    # the truck
    A = S('e1') - .2; put(a, back(.7), A - .45, .36); n = SLID + .35 - A; x = flat(lay(motor(n, 50, 56), bp(noise(int(n * SR)), 150, 900) * .4), 1.2); put(a, x, A, .22); t = A + .2
    while t < S('e3') - .1: put(a, lay(rustle(.12) * .5, squeak() * .10), t, .12); t += .62  # the wipers
    for i in range(5): put(a, laugh(112) * .5, S('e2') + .4 + i * .22, .13) if i < 3 else None
    put(a, giggle(1.2), S('e2') + .55, .20); put(a, rustle(.3), S('e2') + .4, .16); put(a, skid(1.3), S('e3') + .15, .26); put(a, rattle(9, 1.0, 500, 1500), S('e3') + .5, .26); put(a, rustle(.2), S('e3') + .2, .24); put(a, whoosh(1.1, 300, 3400), SLID - .35, .50); put(a, shimmer(), SLID + .3, .30)
    # one minute
    T = S('f1'); put(a, flick(), T + .08, .50); put(a, flick(), T + .2, .44); put(a, flick(), T + .36, .40); put(a, shimmer(), T + .15, .24); put(a, still_(QT - T), T, .07); heartbeat_(a, T + .5, S('f2') - .1, .26)
    ticks(a, S('f1') + .4, QT - .1, .11, .5); put(a, sob(.35, 420), Wd('f2', 4) + .25, .15); put(a, shimmer(), Wd('f2', 6), .16); put(a, gasp_(), Wd('f2', 6) + .3, .16); G = Wd('f3', 7) - .15; feet(a, S('f3') - .1, 0, 1.0, S('f3') + .3, .4, .20, 150); put(a, rustle(.4), S('f3') + .45, .26); put(a, lay(rustle(.3), pop(300)), G, .34); put(a, jingle(), G + .3, .20)
    put(a, rattle(6, .3, 2200, 4200), S('f3b') + .1, .24); put(a, sob(.4, 330), S('f3b') + .5, .24)
    for i in range(3): put(a, laugh(250) * .7, Wd('f3b', 5) + .02 + i * .22, .24)
    put(a, sob(.5, 340), Wd('f4', 4) + .3, .26); put(a, creak(.5, 10, 18, 280), S('f4') + .1, .10); put(a, breath(), Wd('f4', 5) + .1, .16); put(a, rattle(5, .3, 1300, 2600), S('f5') - .1, .34); put(a, thump(170, .1), S('f5') + .02, .34)
    for i in range(5): put(a, creak(.16, 14, 24, 420), S('f5') + .25 + i * .55, .16 - .02 * i)
    put(a, lay(clack(1000), thump(90, .3)), QT, .60)
    for i in range(3): put(a, tone_(), QT + .18 + i * .42, .20 - .03 * i)
    # the hand
    put(a, shimmer(), S('g1') - .35, .16); put(a, snowstep(120), GH - .55, .40); put(a, snowstep(120), GH - .2, .40); put(a, rustle(.25), GH - .02, .40); put(a, breath(), Wd('g1', 5), .14); put(a, sob(.35, 420), Wd('g2', 2) + .3, .15); put(a, lay(snowstep(100), rustle(.35)), S('g3') + .22, .44); put(a, sob(.4, 170), S('g3') + .9, .12); put(a, rustle(.5), Wd('g4', 2) + .1, .34)
    feet(a, END, 0, .95, DUR - .4, .45, .0, 150); t, i = END + .1, 0
    while t < DUR - .35: put(a, snowstep(130 if i % 2 else 170), t, .34 if i % 2 else .22); t += .30; i += 1
    put(a, lay(clack(900), flick()), END + 1.58, .50); put(a, flick(), END + 1.76, .24); put(a, bird(), END + .8, .10); put(a, bird(), END + 1.9, .10)
def laugh(f=120): n = int(.17 * SR); t = t_axis(n); q = np.cumsum(np.interp(t, (0, .17), (f * 1.35, f))) / SR; x = signal.sawtooth(2 * np.pi * q); return (bp(x, 500, 900) + bp(x, 1000, 1900) * .7 + bp(noise(n), 900, 2600) * .15) * env(n, [(0, 0), (.02, 1), (.09, .6), (.17, 0)])
def bubble_(): return lay(*[(pop(260 + 160 * rng.random()) * .5, .13 * i) for i in range(6)])
def heartbeat_(a, t0, t1, g):
    t = t0
    while t < t1: put(a, heart(), t, g); t += .82
main(score, fx)
