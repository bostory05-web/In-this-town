#!/usr/bin/env python3
"""Short "In This Town: Ten Seconds Early": soundtrack. A canon: the glass (celesta) always plays the tune one beat before the street (felt piano). When the little one is missing in the
window, only the glass plays. When the big one is missing, the street plays and nothing answers. He counts to ten: nine notes, and no tenth."""
import os; os.environ['EP'] = 'mirror'
from town_audio import *
DK, JP, UM, RN, SQ = Wd('a2', 4) - .02, Wd('a3', 4) - .04, Wd('a3b', 3), Wd('a3b', 8) - .45, Wd('a5', 3) - .1
FALL, PSH, HO, DOWN = S('c6') - .12, Wd('c5', 1) - .02, Wd('e3', 4) + .12, E('e5', .12); I, HIT = FALL + .26, DOWN + .28; WK = DOWN + 2.55; L1, L2 = Wd('c1', 2) - .12, Wd('c1', 6) - .12; CH = Wd('e1b', 9) - .1
MEL = [(69, 1), (72, 1), (76, 2), (74, 1), (72, 1), (71, 2), (67, 1), (71, 1), (74, 2), (72, 1), (71, 1), (69, 2)]; LOW = [(45, 52, 57, 60), (40, 52, 56, 59), (43, 50, 55, 59), (45, 52, 57, 60)]
def tune(m, t0, b, gain, inst=felt, frm=0, bars=4, oct_=0, end=99., n=99):
    p = c = 0
    for k, l in MEL:
        if frm * 4 <= p < (frm + bars) * 4 and t0 + (p - frm * 4) * b < end and c < n: m.add(inst(hz(k + oct_), max(1.3, l * b * 2.2)), t0 + (p - frm * 4) * b, gain); c += 1
        p += l
def left(m, t0, b, gain, frm=0, bars=2, inst=lambda f, d: pizz(f, .5), end=99.):
    for r in range(bars):
        for j, i in enumerate((0, 2, 1, 2)):
            t = t0 + (r * 4 + j) * b
            if t < end: m.add(inst(hz(LOW[(frm + r) % 4][i]), b * 3), t, gain * (1.15 if j == 0 else .85))
def canon(m, P, a, z, frm=0, gain=.13, glass=.05, low=.10, bars=2):  # the glass one beat ahead of the street
    b = (z - a) / (bars * 4 + 1)
    if glass: tune(m, a, b, glass, celesta, frm, bars, 12)
    if gain: tune(P, a + b, b, gain, felt, frm, bars)
    if low: left(m, a + b, b, low, frm, bars)
def score(m, P):
    canon(m, P, .02, S('a2') - .1, 0, .14, .055, .10); canon(m, P, S('a2') - .1, S('a3b') - .1, 2, .13, .055, .10); canon(m, P, S('a3b') - .1, S('a4') - .1, 0, .13, .055, .10)
    m.add(boom(1.8, 45), DK - .02, .22); canon(m, P, S('a4') - .1, S('a5b') - .1, 2, .13, .05, .09, 2); canon(m, P, S('a5b') - .1, S('a6') - .1, 0, .12, .05, .09)
    canon(m, P, S('a6') - .1, S('a7') - .1, 2, .14, .055, .11); bow(P, S('a6') - .1, S('a7') - .1, (57, 60, 64, 69), .09, att=.4, rel=.3, bright=1500)
    bow(P, S('a7') - .15, S('b1') - .1, (45, 52, 57, 60), .13, att=.5, rel=.4, bright=850); m.add(boom(2.2, 41), S('a7') - .05, .20); m.add(boom(2.6, 38), Wd('a8', 3) - .02, .34)
    for i, k in enumerate((76, 75, 72, 69)): m.add(celesta(hz(k + 12), 2.4), S('a8') + .2 + i * .62, .045); P.add(felt(hz(k), 2.6), S('a8') + .2 + i * .62, .11)
    # two brothers: warm, and the glass follows along
    A, Z = S('b1') - .1, S('b1b') - .1; canon(m, P, A, Z, 0, .15, .045, .11); bow(P, A, Z, (53, 57, 60, 65), .11, att=.5, rel=.3, bright=1600); A, Z = Z, S('b2') - .1; canon(m, P, A, Z, 2, .14, .045, .11); bow(P, A, Z, (52, 55, 59, 64), .10, att=.3, rel=.3, bright=1500)
    A, Z = Z, S('b2b') - .1; canon(m, P, A, Z, 0, .14, .045, .11); A, Z = Z, S('b3') - .15; canon(m, P, A, Z, 2, .13, .045, .10); bow(P, A, Z, (57, 60, 64, 67), .08, att=.4, rel=.2, bright=1500)
    # in the glass, one: the street's piano stops
    A, Z = S('b3') - .15, S('c1') - .15; tune(m, A + .1, .46, .085, celesta, 0, 4, 12, end=Z - .3); bow(P, A, Z, (45, 51, 57), .13, att=.6, rel=.15, bright=800); m.add(boom(2.8, 37), Wd('b3', 6) - .04, .38)
    # ten seconds
    t, i = S('c1') - .12, 0
    while t < FALL - .05: q = (t - S('c1')) / (FALL - S('c1')); P.add(pluck_bass(hz(33 if i % 4 else 28), .5), t, .15 + .08 * q); m.add(wood(1500 if i % 2 else 1200), t, .09 + .05 * q); t += .36 - .14 * max(0, q); i += 1
    m.add(strings([hz(k) for k in (45, 51, 57, 63)], FALL - S('c1') + .1, att=2.0, rel=.05, bright=1900, trem=9), S('c1') - .1, .20); m.add(boom(2.4, 38), S('c1') - .1, .34); m.add(boom(2.8, 33), I, .46)
    bow(P, I + .5, S('d1') - .1, (45, 52, 57), .08, att=.4, rel=.3, bright=700)
    # it was a game
    A, Z = S('d1') - .1, S('d2') - .1; canon(m, P, A, Z, 0, .15, .045, .12); bow(P, A, Z, (53, 57, 60, 65), .11, att=.3, rel=.3, bright=1700); A, Z = Z, S('d3') - .1; canon(m, P, A, Z, 2, .15, .045, .12); A, Z = Z, S('d4') - .1; bow(P, A, Z, (52, 57, 60, 64), .12, att=.4, rel=.3, bright=1400); canon(m, P, A, Z, 0, .13, .04, .09)
    A, Z = Z, S('d5') - .1; canon(m, P, A, Z, 2, .13, .045, 0); A, Z = Z, S('d6') - .1; bow(P, A, Z, (53, 57, 60, 65, 69), .15, att=.5, rel=.25, bright=1700); tune(m, A + .1, (Z - A) / 9, .07, celesta, 0, 2, 12)
    A, Z = Z, S('d7') - .1; bow(P, A, Z, (50, 53, 57, 62), .13, att=.4, rel=.3, bright=1000); P.add(felt(hz(74), 3), A + .2, .14); P.add(felt(hz(72), 3), Wd('d6', 4), .14); P.add(felt(hz(69), 3), Wd('d6', 7), .14); m.add(boom(2.2, 38), Wd('d6', 7) - .04, .24)
    A, Z = Z, S('e1') - .2; bow(P, A, Z, (45, 51, 57), .14, att=.5, rel=.1, bright=800); tune(m, A + .1, .44, .08, celesta, 0, 2, 12, end=Z - .2); m.add(boom(3.0, 33), Wd('d7', 6) - .04, .44)
    # who
    t, i = S('e1') - .12, 0
    while t < S('e3') - .1: P.add(pluck_bass(hz(33 if i % 4 else 28), .6), t, .13); t += .5; i += 1
    bow(P, S('e1b') - .1, CH + .1, (41, 53, 57, 60), .12, att=.6, rel=.3, bright=1000); bow(P, CH, S('e2') - .1, (40, 52, 56, 59), .13, att=.3, rel=.3, bright=1100); P.add(felt(hz(76), 3), Wd('e1b', 3), .13); P.add(felt(hz(74), 3), Wd('e1b', 8), .13); P.add(felt(hz(71), 3), Wd('e1b', 13), .15)
    bow(P, S('e2') - .1, S('e3') - .1, (45, 52, 57, 60), .12, att=.4, rel=.3, bright=1300); P.add(felt(hz(72), 3), S('e2') + .1, .13); P.add(felt(hz(76), 3), Wd('e2', 4), .14)
    # my hat: the tune, very slow, the street alone. Nothing in the glass answers any more
    A, Z = S('e3') - .1, S('e3b') - .1; b = (Z - A) / 8; tune(P, A, b, .18, bars=2); left(P, A, b, .09, 0, 2, felt); bow(P, A, Z, (45, 53, 57, 60), .13, att=.5, rel=.4, bright=1500); A, Z = Z, S('e4') - .1; b = (Z - A) / 4; tune(P, A, b, .16, frm=2, bars=1); bow(P, A, Z, (43, 55, 59, 62), .11, att=.3, rel=.4, bright=1500)
    A, Z = Z, S('e4b') - .3; b = (Z - A) / 4; tune(P, A, b, .16, frm=3, bars=1); bow(P, A, Z, (45, 52, 57, 60), .12, att=.3, rel=.4, bright=1500)
    # he counts: one note a number. There is no tenth
    A = S('e4b') - .2; b = (Wd('e5', 3) - A) / 8; [(P.add(felt(hz(k), 2.6), A + i * b, .17), m.add(wood(1350), A + i * b, .07)) for i, k in enumerate((69, 71, 72, 74, 76, 77, 79, 81, 83))]
    bow(P, A, DOWN + .05, (41, 53, 57, 60, 64), .15, att=1.2, rel=.05, bright=1700); cut(P, HIT - .04, .03); cut(m, HIT - .04, .03); m.add(boom(3.2, 31), HIT, .60)
    bow(P, HIT + 1.0, DUR, (45, 52, 57), .11, att=.9, rel=.5, bright=700); m.add(celesta(hz(88), 2.4), WK + .02, .10); P.add(felt(hz(69), 3.4), WK + .32, .14)
def fx(a):
    ST = lambda t0, t1, g=.045: bedx(a, bp(pink(int((t1 - t0) * SR)), 250, 900), t0, g)
    ST(0, S('a4') - .14); ST(S('a6') - .12, DOWN + .2); ST(HIT + 1.2, DUR, .05)
    for t in (.4, 1.9, S('a6') + .2, S('a7') + .4, S('b1') + .4, S('b1') + 2.3, S('b1b') + .9, S('b2') + .5, S('d1') + 1.4, S('d4') + .5, S('e3b') + .2): put(a, bird(), t, .10)
    glint = lambda t, g=.16: put(a, lay(bell(hz(100), .7) * .5, shimmer() * .5), t, g)  # the glass is a moment ahead
    # duck, jump, umbrella
    glint(.32); put(a, swish(.2), .2, .16); put(a, gasp_(), .5, .16); put(a, lay(rustle(.25), swish(.25)), 1.15, .34); put(a, pop(300), 1.2, .16)
    put(a, swish(.25), S('a2') + .05, .16); put(a, lay(rustle(.2), swish(.2)), DK - .12, .34); put(a, whoosh(.55, 300, 2800), DK + .12, .62); put(a, lay(thump(170, .12), boing(260, .25) * .4), DK + .85, .22)
    put(a, lp(noise(int(1.7 * SR)), 900) * env(int(1.7 * SR), [(0, .1), (.62, 1), (1.7, .05)]) * (.6 + .4 * signal.square(2 * np.pi * 9 * t_axis(int(1.7 * SR)))), JP - .62, .34); put(a, lay(stomp(170), swish(.25)), JP - .02, .34); put(a, stomp(130), JP + .60, .44); glint(Wd('a3', 2) - .1, .12)
    for i in range(4): put(a, bark(430 + 20 * (i % 2)), JP - .1 + i * .36, .24 if i else .2)
    put(a, lay(rustle(.14), pop(420), whoosh(.2, 400, 2600) * .6), UM - .02, .34); glint(UM - .1, .12)
    for i in range(6): put(a, drip(1300 + 220 * (i % 3)), RN - .1 + i * .09, .20)
    rain(a, RN + .1, S('a4') - .14, .24, f=.35); put(a, lay(rustle(.14), pop(400), whoosh(.2, 400, 2600) * .6), RN + .38, .40)
    # the bathroom
    B0 = S('a4') - .14; bedx(a, lp(pink(int((Wd('a5b', 6) - B0 - .1) * SR)), 500), B0, .035)
    for i in range(int((Wd('a4', 5) - S('a4')) / .13)): put(a, scratch(.1), B0 + .1 + i * .13, .17)
    for t in (B0 + .6, B0 + 1.7, S('a5') + .4, S('a5b') + .5): put(a, drip(), t, .15)
    glint(Wd('a4', 5) - .1, .20); put(a, boing(230, .4), Wd('a4', 5) + .05, .16); put(a, lay(splosh(.5), slide([(0, 700), (.2, 260)], .2) * .5), SQ, .60); put(a, lay(splosh(.4), thump(200, .1)), SQ + .12, .34); put(a, sigh_(), SQ + .55, .22)
    glint(S('a5b') + .05, .20); put(a, gasp_(), S('a5b') + .55, .24); put(a, stomp(170), Wd('a5b', 5) - .05, .18); put(a, rustle(.7), Wd('a5b', 6) - .1, .44); put(a, whine(.4), Wd('a5b', 8), .16); put(a, creak(.3, 12, 20, 320), Wd('a5b', 7), .13)
    # the pot; the bike; the pigeons
    P_ = Wd('a6', 3); feet(a, S('a6') - .1, .1, 1.05, P_ - .42, .5, .22, 210); put(a, bikebell(), S('a6') + .3, .20); put(a, whoosh(.35, 500, 2600), P_ - .36, .32); put(a, lay(crack(.4), rattle(9, .5, 1500, 4200) * .8, thump(130, .15)), P_, .62); put(a, flaps(9, .9), P_ + .04, .26); put(a, coo(), S('a6') + .1, .10); feet(a, P_ + .6, .1, 1.05, S('a7') - .1, .5, .22, 210); put(a, bikebell(), P_ + 1.2, .14)
    # the rule
    put(a, giggle(1.2), S('a7') + .6, .13); put(a, back(.6), Wd('a8', 3) - .6, .30); glint(Wd('a8', 3), .24); heartbeat_(a, Wd('a8', 3) + .4, S('b1') - .3, .30); put(a, gasp_(), Wd('a8', 3) + .25, .22)
    # the brothers
    feet(a, S('b1') - .1, .1, 1.05, S('b1b') - .1, .5, .20, 190); feet(a, S('b1') - .02, .1, 1.05, S('b1b') - .1, .36, .13, 250); put(a, bikebell(), S('b1') + 1.0, .14); put(a, giggle(1.3), S('b1') + 2.6, .15); put(a, creak(.7, 8, 16, 260), S('b1') + 1.5, .20)
    t = S('b1b')
    while t < S('b2') - .2: put(a, lay(knock(900) * .5, bell(hz(74), .15) * .2), t, .16); t += .393
    feet(a, S('b1b') - .1, .1, .62, S('b2') - .1, .44, .18, 190); put(a, jingle(), S('b1b') + 1.4, .10); put(a, swish(.2), Wd('b1b', 9), .13)
    put(a, giggle(1.35), S('b2') + .3, .20); put(a, creak(.9, 7, 14, 240), Wd('b2', 4) - .1, .30); put(a, flaps(7, .7), Wd('b2', 5), .22)
    for i in range(4): put(a, stomp(220), S('b2') + .1 + i * .52, .14)
    put(a, lay(pop(620), bell(hz(93), .4) * .6), Wd('b2b', 7) - .02, .32); put(a, giggle(1.35), Wd('b2b', 8) + .1, .16)
    put(a, back(.6), Wd('b3', 5) - .5, .28); glint(Wd('b3', 5) + .05, .22); heartbeat_(a, Wd('b3', 6) + .3, S('c1') - .2, .34)
    # ten seconds: chain, bolts, wind
    put(a, gasp_(), S('c1') - .08, .34); heartbeat_(a, S('c1') + .1, FALL - .5, .30); put(a, giggle(1.35), L1 + .25, .15)
    for i in range(3): put(a, stomp(220), L1 + .12 + i * .58, .16)
    put(a, whoosh(.32, 300, 2400), L2 - .02, .34); put(a, rustle(.7), L2 + .4, .16); put(a, whoosh(.34, 300, 2400), S('c2') - .12, .36); put(a, still_(FALL - S('c2')), S('c2'), .07)
    for t, g in ((S('c1') + .5, .16), (S('c2') + .7, .22), (S('c3') - .05, .34), (S('c3') + .6, .30), (S('c4') + .05, .34)): put(a, lay(creak(.6, 16, 34, 420), rattle(5, .4, 1800, 3600) * .3), t, g)
    for k in (2, 3): put(a, lay(squeak(), knock(1900) * .7), Wd('c3', k) - .04, .32)
    for i in range(3): put(a, lay(bell(hz(98 - 2 * i), .3), knock(2200) * .5), Wd('c3', 3) + .12 + i * .14, .24 - .05 * i)
    put(a, lay(crack(.3), rattle(6, .4, 1600, 3400) * .7), Wd('c4', 3) - .12, .62); put(a, whoosh(.4, 250, 1600), Wd('c4', 3) - .1, .34)
    feet(a, S('c5') - .2, .1, 4.6, PSH - .02, .62, .34, 180, run=True); put(a, lay(thump(120, .2) * 1.2, rustle(.2)), PSH, .74); put(a, whoosh(.5, 300, 2400), PSH + .04, .44); put(a, lay(rustle(.5), thump(95, .3), boing(180, .35) * .3), PSH + .58, .56); put(a, whoosh(.36, 900, 220), FALL - .06, .60)
    put(a, lay(smash(), slam(1.2), crack(.6)), I, 1.0); put(a, rattle(14, 1.1, 700, 3000), I + .12, .42); put(a, flaps(9, .9), I + .05, .30); put(a, lay(slam(.7), rattle(8, .6, 900, 2600) * .5), I + .42, .52)
    for i in range(5): put(a, knock(1200 + 700 * rng.random()), I + .75 + i * .16, .16 - .02 * i)
    for i in range(3): put(a, breath(), S('c6b') - .1 + i * .62, .20)
    # again!
    for i in range(3): put(a, giggle(1.3), S('d1') - .02 + i * .62, .28 - .05 * i)
    put(a, rustle(.4), S('d1') + .1, .16); put(a, rustle(.4), S('d1') + 1.1, .14)
    for i in range(4): put(a, stomp(220), S('d2') + .1 + i * .476, .20)
    put(a, creak(1.1, 7, 15, 230), S('d2') + .5, .34); put(a, giggle(1.35), E('d2') - .1, .18)
    for i in range(9): put(a, rustle(.06), S('d3') - .05 + i * .1, .11)
    put(a, lay(rustle(.12), thump(180, .08) * .4), Wd('d3', 4) + .3, .20); put(a, swish(.3), Wd('d4', 5) - .3, .18); glint(Wd('d4', 5), .16); glint(S('d5') - .05, .18); put(a, sigh_(), Wd('d5', 6) + .1, .24)
    put(a, back(.6), Wd('d6', 3) - .6, .20); put(a, sob(.5, 420), Wd('d6', 5) + .1, .26); put(a, sob(.45, 400), Wd('d6', 7) + .25, .24); put(a, sob(.45, 410), S('d7') + .7, .16); put(a, back(.6), Wd('d7', 6) - .62, .34); glint(Wd('d7', 6), .22); heartbeat_(a, Wd('d7', 6) + .3, S('e2') - .2, .34)
    # the bolt, the ledge, the choice
    put(a, creak(1.0, 6, 13, 210), S('e1') - .15, .44)
    for i in range(5): put(a, lay(bell(hz(98 - i), .3), knock(2100) * .5), S('e1') + .35 + i * .15 * (1 - .08 * i), .30 - .04 * i)
    put(a, creak(.9, 7, 14, 220), CH + .1, .40); put(a, creak(.7, 7, 14, 230), Wd('e2', 3), .32); put(a, still_(DOWN - S('e1')), S('e1'), .06); put(a, sigh_(), Wd('e2', 4) + .3, .20)
    put(a, lay(rustle(.35), stomp(150) * .5), S('e3') + .02, .26); put(a, rustle(.3), HO - .3, .24); put(a, lay(pop(260), rustle(.15)), HO, .34); put(a, swish(.25), Wd('e3', 8), .16); put(a, slide([(0, 520), (.22, 240)], .22), S('e3b') + .15, .22); put(a, giggle(1.35), S('e3b') + .55, .18); put(a, rustle(.2), S('e3b') + .95, .18)
    put(a, creak(.9, 6, 12, 215), S('e4') + .4, .32); put(a, creak(.8, 7, 14, 225), S('e4b') + .5, .36); put(a, sob(.4, 300), Wd('e4b', 3) + .3, .13); put(a, stomp(170), S('e4b') + .1, .14); put(a, stomp(165), S('e4b') + .7, .13)
    put(a, lay(crack(.6), rattle(7, .5, 900, 2600) * .7), DOWN - .06, .70); put(a, whoosh(.34, 900, 200), DOWN, .62); put(a, lay(smash(), slam(1.6), slam(1.0)), HIT, 1.1); put(a, rattle(16, 1.4, 400, 2200), HIT + .1, .50); put(a, flaps(9, .9), HIT + .06, .26)
    for i in range(6): put(a, lay(bell(hz(76 - i), .3) * .5, knock(800 + 500 * rng.random())), HIT + .8 + i * .2, .20 - .025 * i)
    put(a, still_(DUR - HIT - .9), HIT + .9, .10); put(a, sob(.5, 420), HIT + 1.55, .20)
    put(a, lay(clack(1700), bell(hz(100), .4) * .5), WK, .60); put(a, lay(clack(1500), bell(hz(100), .3) * .3), WK + .32, .40)
def heartbeat_(a, t0, t1, g):
    t = t0
    while t < t1: put(a, heart(), t, g); t += .82
main(score, fx)
