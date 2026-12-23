#!/usr/bin/env python3
"""Short "In This Town: One Lie": soundtrack. A child's tune in G major on a felt piano. Every lie takes one thing out of it: first the bells, then the plucks, then the left hand. After
"who are you?" there is nothing at all for a breath. At the end it comes back, plain, and the second voice of the tune (his) answers on the last bar, with the second shadow."""
import os; os.environ['EP'] = 'lie'
from town_audio import *
OFF, CK, SETD, WHO, SHD = Wd('a1', 4) + .22, Wd('f3', 5), Wd('f4', 1) + .45, Wd('e5', 2) + .1, E('f5', .12)
MEL = [(71, 1), (74, 1), (79, 2), (78, 1), (76, 1), (74, 2), (72, 1), (76, 1), (74, 1), (71, 1), (69, 4)]; LOW = [(43, 50, 55, 59), (47, 54, 59, 62), (48, 55, 60, 64), (50, 57, 62, 66)]
def tune(m, t0, beat, gain, inst=felt, frm=0, bars=4, oct_=0, end=99.):
    p = 0
    for k, l in MEL:
        if frm * 4 <= p < (frm + bars) * 4 and t0 + (p - frm * 4) * beat < end: m.add(inst(hz(k + oct_), max(1.4, l * beat * 2.2)), t0 + (p - frm * 4) * beat, gain)
        p += l
def left(m, t0, beat, gain, frm=0, bars=4, inst=felt, end=99.):
    for b in range(bars):
        for j, i in enumerate((0, 2, 1, 2)):
            t = t0 + (b * 4 + j) * beat
            if t < end: m.add(inst(hz(LOW[(frm + b) % 4][i]), beat * 3), t, gain * (1.15 if j == 0 else .85))
def tuneB(m, P, a, z, frm=0, gain=.13, low=.09, pluck=True, bell_=0., end=99.):  # two bars of the tune over a line; what is left of the band plays
    b = (z - a) / 8; tune(P, a, b, gain, frm=frm, bars=2, end=end)
    if low: left(m if pluck else P, a, b, low, frm % 4, bars=2, inst=(lambda f, d: pizz(f, .5)) if pluck else felt, end=end)
    if bell_: tune(m, a, b, bell_, celesta, frm=frm, bars=2, oct_=12, end=end)
def score(m, P):
    b = .30; tune(P, .05, b, .15, bars=2); tune(m, .05, b, .03, celesta, bars=2, oct_=12); left(P, .05, b, .08, bars=2); m.add(boom(2.0, 44), OFF, .24)
    m.add(boom(2.4, 41), Wd('a2', 3) - .06, .30); P.add(felt(hz(66), 3), Wd('a2', 3), .15); P.add(felt(hz(65), 3), Wd('a2', 3) + .45, .13)
    # small lies: playful, and every time somebody forgets him the tune stops on a wrong note
    tuneB(m, P, S('b1') - .1, S('b2') - .1, 0, .13, .10)
    for i, k in enumerate((79, 78, 74)): P.add(felt(hz(k), 2.2), S('b2') + .1 + i * .55, .12)
    P.add(felt(hz(43), 3), S('b2'), .12); m.add(boom(1.6, 46), Wd('b2', 6), .18)
    tuneB(m, P, S('b3') - .1, S('b4') - .1, 2, .13, .10); bow(P, S('b4') + .35, S('g1') - .1, (43, 55, 58), .10, att=.15, rel=.3, bright=1000); P.add(felt(hz(70), 2.6), S('b4') + .75, .13); P.add(felt(hz(66), 2.6), S('b4') + 1.25, .12)
    tuneB(m, P, S('g1') - .1, S('g2') - .1, 0, .13, .10); A, Z = S('g2') - .1, S('b5') - .1; b = (Z - A) / 8; left(m, A, b, .15, 2, bars=2, inst=lambda f, d: pizz(f, .5)); tuneB(m, P, A, Z, 2, .15, .09)
    for i, k in enumerate((79, 78, 75, 74, 70)): P.add(felt(hz(k), 2.2), A + .1 + i * b * 1.5, .16)
    tuneB(m, P, S('b5') - .1, S('b6') - .1, 2, .12, .085); bow(P, S('b6') - .1, S('b7') - .3, (43, 55, 58), .12, att=.3, rel=.3, bright=1000); P.add(felt(hz(70), 2.6), S('b6') + .1, .13); P.add(felt(hz(67), 2.6), S('b6') + .65, .13); P.add(felt(hz(62), 2.8), S('b6') + 1.15, .12)
    A, Z = S('b7') - .3, S('b8') - .1; bow(P, A, Z, (40, 52, 55, 59), .12, att=.4, rel=.35, bright=900); m.add(boom(2.0, 41), Wd('b7', 4), .20)
    for i, k in enumerate((71, 67, 66, 64)): P.add(felt(hz(k), 2.6), A + .25 + i * (Z - A) / 4.4, .13)
    A, Z = S('b8') - .1, S('c1') - .15; b = (Z - A) / 8; tune(P, A, b, .13, bars=2, inst=music_box); bow(P, A, Z, (43, 50, 55, 58), .10, att=.4, rel=.35, bright=900)
    # the honest year: the whole band walks with him
    A = S('c1') - .15; Z = S('c2') - .12; tuneB(m, P, A, Z, 0, .17, .11, bell_=.035); left(P, A, (Z - A) / 8, .07, bars=2); bow(P, A, Z + .1, (55, 59, 62, 67), .13, att=.3, rel=.25, bright=1700)
    A, Z = Z, S('c3') - .12; tuneB(m, P, A, Z, 2, .13, .10); A, Z = Z, S('c4') - .12; tuneB(m, P, A, Z, 0, .13, .10); A = Z; Z = Wd('c4', 5) - .12; bow(P, A, Z, (45, 52, 57), .09, att=.3, rel=.2, bright=900); P.add(felt(hz(64), 2.4), A + .2, .13); P.add(felt(hz(60), 2.4), A + .9, .12)
    A, Z = Z, S('c5') - .15; tuneB(m, P, A, Z, 0, .18, .12, bell_=.04); bow(P, A, Z, (43, 55, 59, 62, 67), .15, att=.15, rel=.3, bright=1900); A, Z = Z, S('d1') - .2; b = (Z - A) / 16; tune(P, A, b, .17, bars=4); tune(m, A, b, .03, celesta, bars=4, oct_=12); left(P, A, b, .09, bars=4); bow(P, A, Z, (55, 59, 62, 67), .11, att=.4, rel=.35, bright=1500)
    # the hospital: held, bare
    bow(P, S('d1') - .1, S('d2'), (45, 52, 57, 60), .12, att=.7, rel=.4, bright=900); P.add(felt(hz(64), 3), Wd('d1', 4), .13); P.add(felt(hz(60), 3), Wd('d1', 8), .13); m.add(boom(2.2, 40), S('d1') - .05, .22); P.add(felt(hz(59), 3), Wd('d1b', 4), .13); m.add(boom(1.8, 40), Wd('d1b', 4) + .1, .20)
    bow(P, S('d2') - .1, S('d3'), (40, 52, 55, 59), .11, att=.5, rel=.4, bright=850); P.add(felt(hz(67), 3), S('d2') + .2, .12); P.add(felt(hz(66), 3), Wd('d2', 4), .12)
    bow(P, S('d3') - .1, S('d4'), (41, 53, 57, 60), .11, att=.5, rel=.4, bright=1000); P.add(felt(hz(71), 3), S('d3') + .1, .13); P.add(felt(hz(74), 3), S('d3', .45), .13); P.add(felt(hz(72), 3), Wd('d3', 5), .13)
    bow(P, S('d4') - .1, S('e1') - .1, (43, 55, 59, 62), .11, att=.5, rel=.4, bright=1200); P.add(felt(hz(74), 3), S('d4') + .5, .12); P.add(felt(hz(71), 3), S('d4') + 1.2, .12)
    # what the truth would do: the tune in minor, a music box in the dark
    bow(P, S('e1') - .1, S('e2') - .1, (38, 50, 57, 62), .12, att=.5, rel=.4, bright=900); m.add(boom(2.4, 37), S('e1') - .05, .22); A, Z = S('e2') - .1, S('e2b') - .14; b = (Z - A) / 12
    for i, k in enumerate((67, 70, 74, 73, 72, 70, 69, 66, 67)): P.add(music_box(hz(k + 12), 2.4), A + .05 + i * b * 1.3, .10)
    bow(P, A, Z + .1, (43, 50, 55, 58), .11, att=.5, rel=.4, bright=800)
    A, Z = S('e2b') - .14, S('e3') - .2; b = (Z - A) / 8; tune(P, A, b, .11, bars=2, inst=music_box); bow(P, A, Z + .1, (43, 55, 59, 62), .09, att=.4, rel=.4, bright=1200)
    # one last lie: the tune, very slow
    t0, t1 = S('e3') - .1, WHO; b = (t1 - t0) / 8; tune(P, t0, b, .18, bars=2, end=t1); left(P, t0, b, .09, bars=2, end=t1); bow(P, t0, t0 + 4 * b, (43, 55, 59, 62), .13, att=.4, rel=.4, bright=1500); bow(P, t0 + 4 * b, t1, (47, 54, 59, 62), .15, att=.4, rel=.05, bright=1900)
    fade_(P, WHO - .25, WHO + .1); fade_(m, WHO - .25, WHO + .1)  # she forgets: it goes out of the room
    m.add(boom(2.8, 38), S('e6') - .05, .32); P.add(felt(hz(66), 3), E('e6', .12), .14); P.add(felt(hz(65), 3), E('e6', .55), .12); bow(P, E('e6', .3), S('f1'), (43, 50, 58), .09, att=.8, rel=.5, bright=750); P.add(felt(hz(62), 3.4), Wd('e7', 2) + .1, .15); P.add(felt(hz(58), 3.4), E('e7', .45), .13)
    # without him: only the right hand
    t0, t1 = S('f1') - .1, S('f1b') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .13, bars=2, inst=music_box); bow(P, t0, t1 + .1, (43, 50, 58), .08, att=.6, rel=.4, bright=800)
    t0, t1 = S('f1b') - .1, S('f2') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .12, frm=2, bars=2); bow(P, t0, t1 + .1, (40, 52, 55, 59), .10, att=.5, rel=.4, bright=850)
    t0, t1 = S('f2') - .1, S('f3') - .1; b = (t1 - t0) / 16; tune(P, t0, b, .13, bars=4); bow(P, t0, t1 + .1, (45, 52, 57), .08, att=.5, rel=.4, bright=800)
    t0, t1 = S('f3') - .1, S('f4') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .14, bars=2); left(P, t0, b, .07, bars=2); bow(P, t0, t1 + .1, (43, 55, 59), .10, att=.5, rel=.4, bright=1200)
    t0, t1 = S('f4') - .1, S('f5') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .14, frm=2, bars=2); left(P, t0, b, .08, 2, bars=2); bow(P, t0, t1 + .1, (48, 55, 60, 64), .11, att=.5, rel=.4, bright=1300)
    t0 = S('f5') - .1; bow(P, t0, SHD + .1, (45, 57, 60, 64), .10, att=.5, rel=.3, bright=1200); P.add(felt(hz(72), 3), t0 + .1, .14); P.add(felt(hz(76), 3), t0 + .65, .14)
    # the second shadow: home, and his voice under hers
    bow(P, SHD - .1, DUR, (43, 50, 55, 59, 62), .18, att=.5, rel=.6, bright=1900)
    for i, (k, c) in enumerate(((71, 62), (74, 67), (79, 71), (78, 69), (79, 71))): P.add(felt(hz(k), 3.4), SHD + .05 + i * .46, .19); P.add(felt(hz(c), 3.4, .8), SHD + .28 + i * .46, .13)
    for i, k in enumerate((86, 91)): m.add(celesta(hz(k), 2), SHD + 2.0 + i * .15, .045)
def fade_(m, t0, t1): i, j, e = int(t0 * SR), int(t1 * SR), int((t1 + .02) * SR); k = int((S('e6') - .12) * SR); m.x[:, i:j] *= np.linspace(1, 0, j - i); m.x[:, j:max(j, k)] = 0
def fx(a):
    # the vase, his feet, the picture
    put(a, rattle(5, .5, 1800, 3600), .02, .22); put(a, bark(430), .30, .18); put(a, creak(.3, 20, 40, 500), .55, .10); put(a, swish(.35), .75, .12)
    put(a, lay(velcro(.5), rustle(.6) * .7), OFF - .02, .60); put(a, boing(260, .4), OFF, .16)
    for i in range(16): put(a, lay(knock(2300 + 900 * rng.random()) * .6, rustle(.08)), OFF + .18 + .06 * i, .16 * (1 - i / 24))
    put(a, whoosh(.3, 300, 2400), Wd('a2', 3) - .26, .34); put(a, lay(stomp(150), thump(80, .25) * .6), Wd('a2', 3) - .02, .36)
    # the classroom: children far away, birds, chalk, the dog
    cl = lambda t0, t1: bedx(a, bp(pink(int((t1 - t0) * SR)), 300, 1300), t0, .035)
    cl(S('b1') - .1, S('b3') - .12); cl(S('b5') - .1, S('b7') - .3); bell_ = lay(*[(bell(hz(88), .5) * .8, i * .07) for i in range(9)]); put(a, bell_, S('b2') - .12, .17)
    put(a, rustle(.4), S('b1') + .15, .22); put(a, swish(.25), S('b1') + .05, .12); put(a, whine(.5), Wd('b1', 5) + .3, .24); put(a, bark(440), Wd('b1', 7) + .15, .30); put(a, bird(), S('b1') + .3, .09)
    put(a, lay(stomp(170), knock(500) * .3), S('b2') + .1, .16)
    for i in range(3): put(a, scratch(.12), S('b2') + .15 + i * .17, .13)
    put(a, pop(300), Wd('b2', 4) + .1, .20); put(a, rustle(.2), Wd('b2', 4) + .28, .12)
    # the bus: brakes, the door folds away; then it roars by, through the puddle
    B0, B1 = S('b3') - .12, S('b4') - .1; put(a, motor(.7, 62, 40), B0, .30); bedx(a, motor(B1 - B0 + .5, 38, 38), B0, .06, f=.2); put(a, squeal(.45), B0 + .08, .16); put(a, hiss(.5), B0 + .42, .34); put(a, lay(clack(900), whoosh(.3, 200, 1200) * .3), B0 + .5, .26); put(a, bird(), B0 + 1.3, .10); put(a, stomp(170), B0 + .72, .18); put(a, pop(420), Wd('b3', 8) + .05, .16)
    put(a, motor(1.5, 52, 96), B1 + .05, .60); put(a, whoosh(.9, 200, 2600), B1 + .18, .46); put(a, splash_(), B1 + .44, .62); put(a, horn_(), B1 + .95, .10)
    for i in range(5): put(a, drip(1200 + 260 * i), B1 + .95 + i * .13, .12)
    # Grandma: wool over his head; the dial, a whisper, he looks round
    G = S('g1') - .12; put(a, rustle(.5), G + .02, .34); put(a, pop(360), G + .16, .26); put(a, creak(.35, 26, 44, 700), G + .55, .14); put(a, rustle(.3), G + .75, .20); ticks(a, G, S('b5') - .15, .13); put(a, hum_(.5, 260, 330), G + 1.5, .12)
    G = S('g2') - .12
    for i in range(3): put(a, lay(*[(knock(2300) * .5, .035 * j) for j in range(5 - i)]), G + .1 + i * .26, .16)
    put(a, lay(knock(1700) * .6, (knock(1500) * .4, .05)), Wd('g2', 3, 1) + .12, .24); put(a, rustle(.2), Wd('g2', 3, 1) + .3, .16); put(a, swish(.25), Wd('g2', 8), .18); put(a, swish(.25), Wd('g2', 8) + .5, .14); put(a, pop(520), Wd('g2', 9) + .1, .18)
    put(a, giggle(), S('b5') + 1.2, .20); put(a, swish(.2), S('b5') + .7, .13); put(a, boing(210, .5), S('b5') + .9, .15); put(a, bird(), S('b5') + .5, .08)
    put(a, scrape(.3, 500, 2200), S('b6') - .05, .20); put(a, giggle(), S('b6') + .25, .24); put(a, giggle(1.25), S('b6') + .55, .20)
    for i in range(2): put(a, stomp(190), S('b6') + .1 + .28 * i, .20)
    # chalk, two strokes; leaves go by
    C = Wd('b7', 2) - .12; put(a, chalk_(.27), C, .42); put(a, chalk_(.27), C + .31, .46); put(a, rustle(.7), S('b7') - .2, .16); put(a, sigh_(), Wd('b7', 4) + .25, .24); put(a, still_(E('b7', .2) - S('b7')), S('b7') - .1, .05); put(a, lay(knock(2100) * .5, (knock(1900) * .3, .07)), Wd('b7', 4) + .1, .14)
    # dinner: the three of them laugh
    D = S('b8') - .12
    for i, k in enumerate((1.3, .62, .9, 1.25)): put(a, giggle(k), D + .1 + i * .52, .15)
    for i in range(4): put(a, spoon(), D + .25 + i * .58, .13)
    ticks(a, D, S('c1') - .2, .07)
    # the honest year: his steps through spring, leaves, snow, spring
    Y, D = S('c1') - .15, S('c2') - .12 - (S('c1') - .15); st = .44 / 1.5 * .86 / .5
    t = Y + .1
    while t < Y + D - .1: w = .46 < (t - Y) / D < .74; put(a, lay(rustle(.16) * .8, thump(110, .1) * .4) if w else stomp(200 + 20 * rng.random()), t, .24 if w else .20); t += .29
    put(a, bird(), Y + .15, .11); put(a, rustle(.8), Y + .26 * D, .22); put(a, whoosh(.45, 300, 2000), Y + .46 * D - .2, .24); put(a, still_(.28 * D), Y + .46 * D, .16); put(a, whoosh(.45, 300, 2000), Y + .74 * D - .2, .24); put(a, bird(), Y + .78 * D, .12); put(a, bark(470), Y + .85 * D, .14)
    # soup
    C = S('c2'); NO = Wd('c2', 7) - .05; put(a, spoon(), C + .15, .26); put(a, spoon(), C + .55, .16); bubble(a, C - .1, S('c3') - .15, .05); ticks(a, C - .1, S('c3') - .15, .08); put(a, gulp_(), NO - .5, .30); put(a, spoon(), NO + .55, .22); put(a, hum_(.45, 230, 180), NO + .35, .16)
    # the window
    C = S('c3'); ME = Wd('c3', 8) - .25; put(a, lay(crack(.4), rattle(9, .6, 2600, 5200) * .8), C - .1, .50); put(a, stomp(120), C + .3, .28); put(a, stomp(125), C + .62, .24); put(a, swish(.22), ME, .24); put(a, giggle(1.3), ME + .35, .20)
    # grounded; then the whole street waves
    C = S('c4'); W4 = Wd('c4', 5) - .12
    for i in range(int((W4 - C) / .53) + 1): put(a, lay(thump(170, .1), boing(300, .16) * .3), C - .05 + i * .53, .17)
    put(a, giggle(1.15), C + .35, .14); put(a, sigh_(), C + .5, .22); put(a, bird(), C + .9, .10); tw = S('c5') - .15
    for i, k in enumerate((1.0, 1.25, .8, 1.12)): put(a, giggle(k), W4 + .1 + i * .37, .17)
    for i in range(int((tw - W4) / .3)): put(a, stomp(200), W4 + .08 + .3 * i, .15)
    put(a, bark(450), W4 + .5, .22); put(a, bark(470), W4 + 1.15, .20); put(a, bell(hz(86), .8), W4 + .25, .10); put(a, bird(), W4 + .8, .10)
    # the cookie
    CB, GV = Wd('c5', 6), Wd('c5', 12); put(a, crack_(), CB, .70); put(a, giggle(1.2), CB + .6, .16); put(a, bird(), S('c5') + .1, .09); put(a, rustle(.2), GV, .14); put(a, lay(crunch_(), (crunch_() * .8, .24)), GV + .6, .22)
    # the hospital: a hum, a far beep that stops when she forgets
    H0 = S('d1') - .15
    for x, y in ((H0, S('e2') - .1), (S('e3') - .2, E('e7', 1.0))): bedx(a, lp(brown(int((y - x) * SR)), 260) + bp(pink(int((y - x) * SR)), 500, 1200) * .15, x, .05)
    t = S('d1') + .1
    while t < WHO:
        if not S('e2') - .15 < t < S('e3') - .2: put(a, np.sin(2 * np.pi * 1040 * t_axis(int(.1 * SR))) * np.hanning(int(.1 * SR)), t, .085)
        t += .92
    put(a, lay(thump(95, .3), whoosh(.35, 200, 900) * .3), S('d1') + .12, .46); put(a, creak(.5, 20, 34, 420), S('d1') + .3, .18); put(a, lay(thump(90, .2) * .7, (thump(85, .18) * .4, .28)), S('d1') + 1.0, .22); feet(a, S('d1') + .1, .1, 1.75, S('d1') + 1.6, .62, .26, 230)
    put(a, sob(.45, 330), Wd('d1', 10) + .1, .16); put(a, swish(.16), S('d1b') + .05, .12); put(a, swish(.16), S('d1b') + .5, .12); put(a, heart(), Wd('d1b', 4) + .02, .30); put(a, heart(), Wd('d1b', 4) + .7, .24); put(a, gasp_(), S('d2') + .05, .26); put(a, rustle(.3), Wd('d2', 4) + .1, .16); put(a, creak(.35, 10, 18, 300), Wd('d2', 5), .10)
    put(a, stomp(200), S('d3') - .02, .16); put(a, stomp(210), S('d3') + .16, .13); put(a, rustle(.3), S('d3') + .28, .28); put(a, rustle(.16), S('d3b') + .05, .24); put(a, rustle(.16), S('d3b') + .5, .24); put(a, sob(.35, 420), S('d4') + .05, .13); put(a, heart(), S('e1') - .05, .26); put(a, heart(), S('e1') + .75, .28); put(a, heart(), S('e1') + 1.5, .30)
    # what he sees: her room at night, the rain on the window
    R1 = Wd('e2', 5) - .12; put(a, sob(.5, 420), S('e2') + .1, .26); put(a, sob(.45, 400), S('e2') + .8, .22); cricket_ = R1 - S('e2') + .1; put(a, cricket(cricket_), S('e2') - .1, .05); rain(a, R1, S('e2b') - .14, .16, inside=True); put(a, thunder_(.5), R1 + .3, .16); ticks(a, R1, S('e2b') - .14, .09)
    GO = Wd('e2b', 5) - .02; put(a, lay(poof_(), pop(240) * .5), GO, .46); put(a, shimmer(), GO + .1, .14); put(a, giggle(1.3), GO + 1.0, .13); put(a, bird(), S('e2b') + .2, .10); put(a, bird(), GO + 1.5, .09)
    put(a, heart(), S('e3') - .1, .26); put(a, heart(), S('e3') + .65, .28); put(a, sob(.4, 300), S('e3') + .2, .08)
    put(a, lay(stomp(140), rustle(.3)), Wd('e3', 5) - .08, .24); put(a, lay(rustle(.18), (knock(1700) * .5, .12)), Wd('e3', 5) + .22, .22); put(a, giggle(1.3), S('e5') + .1, .12)
    put(a, boom(1.8, 42), WHO, .40); put(a, back(.5), WHO - .5, .16); put(a, tone([(0, 2900), (1.6, 2890)], 1.6, (1,)) * env(int(1.6 * SR), [(0, 0), (.5, 1), (1.6, 0)]), WHO + .3, .022)
    put(a, sob(.5, 300), E('e7', .3), .20)
    for i in range(5): put(a, stomp(230), E('e7', .66) + i * .25, .20)
    # night; pictures; the cookie; the shadow
    put(a, cricket(S('f2') - S('f1')), S('f1') - .1, .05); FB = S('f1b'); ticks(a, FB - .1, S('f2') - .2, .09); put(a, sob(.5, 260), FB + .05, .24); put(a, sob(.45, 250), FB + .75, .18); feet(a, FB - .1, .1, .78, Wd('f1b', 4), .3, .16, 260); put(a, rustle(.6), Wd('f1b', 4) + .05, .30); put(a, rustle(.3), Wd('f1b', 6), .18); put(a, breath(), S('f1') + .3, .13); put(a, breath(), S('f1') + 1.4, .10); put(a, creak(.6, 8, 16, 260), S('f1') + 1.1, .13)
    ticks(a, S('f2') - .1, S('f3') - .2, .09); put(a, creak(.4, 10, 18, 320), S('f2', .7), .07); put(a, lay(knock(1300) * .4, rustle(.2)), S('f2b') + .5, .24); put(a, bird(), S('f2b') + .2, .10); put(a, stomp(240), S('f2b') + 1.0, .16); put(a, stomp(240), S('f2b') + 1.25, .14)
    for t in (S('f3') + .1, S('f3') + 1.2, S('f4') + 1.0, S('f5') + .3, SHD + .5, SHD + 1.7): put(a, bird(), t, .09)
    put(a, crack_(), CK, .75); put(a, lay(knock(900) * .6, thump(210, .08) * .5), SETD, .32)
    for i in range(6): put(a, thump(120, .08), S('f5') + .2 + i * .17, .07)  # the dog's tail on the boards
    for i in range(8): put(a, thump(125, .08), SHD + .1 + i * .17, .11)
    put(a, lay(shimmer(), (shimmer() * .7, .3)), SHD + .12, .26); put(a, swish(.4), SHD + .32, .14)
def motor(d, f0, f1):  # an old engine: a growl whose turns climb or fall
    n = int(d * SR); t = t_axis(n); ph = 2 * np.pi * np.cumsum(np.interp(t, (0, d), (f0, f1))) / SR; x = lp(signal.sawtooth(ph) + .7 * signal.sawtooth(ph * 2.01) + .5 * signal.square(ph * .5), 520) + lp(noise(n), 300) * .5; return x * np.minimum(1, np.minimum(t / .06, (d - t) / .16).clip(0))
def squeal(d): n = int(d * SR); t = t_axis(n); return bp(np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, d), (1900, 1450)) * (1 + .01 * np.sin(2 * np.pi * 31 * t))) / SR) + noise(n) * .5, 1200, 2600) * np.hanning(n)
def hiss(d): n = int(d * SR); return bp(noise(n), 2500, 8000) * env(n, [(0, 0), (.02, 1), (.2, .5), (d, 0)])
def splash_(): n = int(.9 * SR); return flat(lay(bp(noise(n), 700, 6500) * env(n, [(0, 0), (.02, 1), (.25, .45), (.9, 0)]), lp(noise(n), 500) * env(n, [(0, 0), (.01, 1), (.15, .2), (.9, 0)]) * 1.2), 1.4)
def horn_(): n = int(.5 * SR); t = t_axis(n); return lp(signal.sawtooth(2 * np.pi * 349 * t) + signal.sawtooth(2 * np.pi * 440 * t), 1800) * env(n, [(0, 0), (.03, 1), (.4, .9), (.5, 0)])
def gulp_(): n = int(.16 * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, .06, .16), (190, 420, 150))) / SR) * np.hanning(n)
def hum_(d, f0, f1): n = int(d * SR); t = t_axis(n); return lp(signal.sawtooth(2 * np.pi * np.cumsum(np.interp(t, (0, d), (f0, f1))) / SR), 700) * np.hanning(n)
def sigh_(): n = int(.8 * SR); return bp(noise(n), 400, 1700) * env(n, [(0, 0), (.12, 1), (.8, 0)])
def gasp_(): n = int(.38 * SR); return bp(noise(n), 900, 3800) * env(n, [(0, 0), (.3, 1), (.38, 0)])
def whisper_(d): n = int(d * SR); x = bp(noise(n), 1800, 6000); return x * (.35 + .65 * np.abs(lp(noise(n), 7)) / (np.abs(lp(noise(n), 7)).max() + 1e-9) * 1.4) * env(n, [(0, 0), (.05, 1), (max(.06, d - .1), 1), (d, 0)])
def chalk_(d): n = int(d * SR); t = t_axis(n); return bp(noise(n), 1500, 5200) * np.hanning(n) * (.55 + .45 * np.sin(2 * np.pi * 47 * t)) + np.sin(2 * np.pi * 2350 * t) * np.hanning(n) * .03
def poof_(): n = int(.5 * SR); return flat(lay(bp(noise(n), 250, 2400) * env(n, [(0, 0), (.015, 1), (.14, .4), (.5, 0)]), thump(120, .16) * .6), 1.4)
def crunch_(): return flat(lay(*[(knock(1500 + 1500 * rng.random()) * rng.random(), .16 * rng.random()) for _ in range(9)]), 1.5)
def giggle(k=1.0):  # a child's laugh, no words
    out = np.zeros(int(.75 * SR))
    for i in range(5):
        d = .075; n = int(d * SR); t = t_axis(n); f = (520 - 32 * i) * k; s = signal.sawtooth(2 * np.pi * np.cumsum(f * (1 + .18 * np.sin(np.pi * t / d))) / SR); x = (bp(s, 700, 1500) + bp(s, 2300, 3300) * .4 + bp(noise(n), 900, 4000) * .15) * np.hanning(n); j = int(i * .125 * SR); out[j:j + n] += x * (1 - .12 * i)
    return out
def crack_(): return flat(lay(crack(.25) * .8, knock(1500), (rattle(5, .25, 1800, 3400) * .35, .03)), 1.5)  # a cookie in two
def still_(d): x = np.asarray(still_wind(d), float); return x.mean(0) if x.ndim > 1 else x
def heart(): return lay(thump(56, .28), (thump(52, .24) * .7, .17))
def breath(): n = int(.9 * SR); return bp(noise(n), 300, 1300) * np.hanning(n)
main(score, fx)
