#!/usr/bin/env python3
"""Short "In This Town: One Lie": soundtrack. A child's tune in G major on a felt piano. Every lie takes one thing out of it: first the bells, then the plucks, then the left hand. After
"who are you?" there is nothing at all for a breath. At the end it comes back, plain, and the second voice of the tune (his) answers on the last bar, with the second shadow."""
import os; os.environ['EP'] = 'lie'
from town_audio import *
OFF, Y0, CK, SETD, WHO, SHD = Wd('a1', 4) + .22, Wd('b1', 4) - .35, Wd('d3', 4), Wd('d3', 4) + .75, Wd('c3', 2) + .1, E('d4', .1)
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
def score(m, P):
    b = .30; tune(P, .05, b, .15, bars=2); tune(m, .05, b, .03, celesta, bars=2, oct_=12); left(P, .05, b, .08, bars=2)
    m.add(boom(2.0, 44), OFF, .24)
    t0, t1 = S('a2') - .1, S('a3') - .1; b = (t1 - t0) / 8; left(m, t0, b, .10, bars=2, inst=lambda f, d: pizz(f, .5)); tune(P, t0, b, .13, bars=2)
    for i, k in enumerate((79, 78, 74)): P.add(felt(hz(k), 2.2), S('a3') + .1 + i * .55, .12)
    P.add(felt(hz(43), 3), S('a3'), .12); m.add(boom(1.6, 46), Wd('a3', 7), .18)
    t0, t1 = S('a4') - .1, S('a5') - .1; b = (t1 - t0) / 8; left(m, t0, b, .085, 2, bars=2, inst=lambda f, d: pizz(f, .5)); tune(P, t0, b, .12, frm=2, bars=2)
    bow(P, S('a5') - .1, S('b1') - .1, (43, 55, 58), .11, att=.3, rel=.3, bright=1000); P.add(felt(hz(70), 2.6), S('a5') + .1, .13); P.add(felt(hz(67), 2.6), S('a5') + .65, .13)
    # the honest year: warm, everything is there
    t0, t1 = S('b1') - .1, S('b2') - .15; b = (t1 - t0) / 8; tune(P, t0, b, .17, bars=2); tune(m, t0, b, .03, celesta, bars=2, oct_=12); left(P, t0, b, .09, bars=2); bow(P, t0, t1 + .1, (55, 59, 62, 67), .12, att=.4, rel=.25, bright=1600)
    # the hospital: held, bare
    bow(P, S('b2') - .1, S('b3'), (45, 52, 57, 60), .12, att=.7, rel=.4, bright=900); P.add(felt(hz(64), 3), Wd('b2', 5), .13); P.add(felt(hz(60), 3), Wd('b2', 8), .13)
    bow(P, S('b3') - .1, S('b4'), (41, 53, 57, 60), .11, att=.5, rel=.4, bright=1000); P.add(felt(hz(71), 3), S('b3') + .1, .13); P.add(felt(hz(74), 3), S('b3', .45), .13); P.add(felt(hz(72), 3), Wd('b3', 6), .13)
    bow(P, S('b4') - .1, S('c1') - .1, (43, 55, 59, 62), .11, att=.5, rel=.4, bright=1200); P.add(felt(hz(74), 3), S('b4') + .5, .12); P.add(felt(hz(71), 3), S('b4') + 1.2, .12)
    # one last lie: the tune, very slow
    t0, t1 = S('c1') - .1, WHO; b = (t1 - t0) / 8; tune(P, t0, b, .17, bars=2, end=t1); left(P, t0, b, .08, bars=2, end=t1); bow(P, t0, t0 + 4 * b, (43, 55, 59, 62), .12, att=.4, rel=.4, bright=1500); bow(P, t0 + 4 * b, t1, (47, 54, 59, 62), .14, att=.4, rel=.05, bright=1800)
    fade_(P, WHO - .25, WHO + .1); fade_(m, WHO - .25, WHO + .1)  # she forgets: it goes out of the room
    m.add(boom(2.6, 38), Wd('c3', 9) - .05, .30); P.add(felt(hz(66), 3), E('c3', .12), .14); P.add(felt(hz(65), 3), E('c3', .55), .12)
    # without him: only the right hand
    t0, t1 = S('d1') - .1, S('d2') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .13, bars=2, inst=music_box); bow(P, t0, t1 + .1, (43, 50, 58), .08, att=.6, rel=.4, bright=800)
    t0, t1 = S('d2') - .1, S('d3') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .13, frm=2, bars=2); bow(P, t0, t1 + .1, (45, 52, 57), .08, att=.5, rel=.4, bright=800)
    t0, t1 = S('d3') - .1, S('d4') - .1; b = (t1 - t0) / 8; tune(P, t0, b, .14, bars=2); left(P, t0, b, .07, bars=2); bow(P, t0, t1 + .1, (43, 55, 59), .10, att=.5, rel=.4, bright=1200)
    t0 = S('d4') - .1; bow(P, t0, SHD + .1, (45, 57, 60, 64), .10, att=.5, rel=.3, bright=1200); P.add(felt(hz(72), 3), t0 + .1, .14); P.add(felt(hz(76), 3), t0 + .65, .14)
    # the second shadow: home, and his voice under hers
    bow(P, SHD - .1, DUR, (43, 50, 55, 59, 62), .17, att=.5, rel=.6, bright=1900)
    for i, (k, c) in enumerate(((74, 67), (71, 62), (79, 71))): P.add(felt(hz(k), 3.4), SHD + .05 + i * .42, .19); P.add(felt(hz(c), 3.4, .8), SHD + .26 + i * .42, .13)
    for i, k in enumerate((86, 91)): m.add(celesta(hz(k), 2), SHD + .9 + i * .15, .045)
def fade_(m, t0, t1): i, j, e = int(t0 * SR), int(t1 * SR), int((t1 + .02) * SR); k = int(E('c3', -.75) * SR); m.x[:, i:j] *= np.linspace(1, 0, j - i); m.x[:, j:max(j, k)] = 0
def fx(a):
    # the vase, his feet, the picture
    put(a, rattle(5, .5, 1800, 3600), .02, .22); put(a, bark(430), .30, .18); put(a, creak(.3, 20, 40, 500), .55, .10); put(a, swish(.35), .75, .12)
    put(a, lay(velcro(.5), rustle(.6) * .7), OFF - .02, .60); put(a, boing(260, .4), OFF, .16)
    for i in range(16): put(a, lay(knock(2300 + 900 * rng.random()) * .6, rustle(.08)), OFF + .18 + .06 * i, .16 * (1 - i / 24))
    # the classroom: children far away, birds, chalk, the dog
    cl = lambda t0, t1: bedx(a, bp(pink(int((t1 - t0) * SR)), 300, 1300), t0, .035)
    cl(S('a2') - .1, S('b1') - .15); bell_ = lay(*[(bell(hz(88), .5) * .8, i * .07) for i in range(9)]); put(a, bell_, S('a3') - .12, .17)
    put(a, rustle(.4), S('a2') + .15, .22); put(a, swish(.25), S('a2') + .05, .12); put(a, whine(.5), Wd('a2', 5) + .3, .24); put(a, bark(440), Wd('a2', 7) + .15, .30); put(a, bird(), S('a2') + .3, .09)
    put(a, lay(stomp(170), knock(500) * .3), S('a3') + .1, .16)
    for i in range(3): put(a, scratch(.12), S('a3') + .15 + i * .17, .13)
    put(a, pop(300), Wd('a3', 5) + .1, .20); put(a, rustle(.2), Wd('a3', 5) + .28, .12)
    put(a, giggle(), S('a4') + 1.2, .20); put(a, swish(.2), S('a4') + .7, .13); put(a, boing(210, .5), S('a4') + .9, .15); put(a, bird(), S('a4') + .5, .08)
    put(a, scrape(.3, 500, 2200), S('a5') - .05, .20); put(a, giggle(), S('a5') + .25, .24); put(a, giggle(1.25), S('a5') + .55, .20)
    for i in range(2): put(a, stomp(190), S('a5') + .1 + .28 * i, .20)
    # the year: the cookie, spring, leaves, snow, spring
    put(a, crack_(), S('b1') + .28, .55); put(a, giggle(1.2), S('b1') + 1.35, .15); put(a, bird(), S('b1') + .1, .09)
    for i, t in enumerate(np.linspace(Y0, S('b2') - .35, 4)): put(a, whoosh(.45, 300, 2000), t, .13)
    put(a, rustle(.7), Y0 + .25, .18); put(a, still_(.8), Y0 + .75, .10); put(a, bird(), S('b2') - .3, .10); put(a, bark(470), S('b1') + 1.7, .12)
    # the hospital: a hum, a far beep that stops when she forgets
    n = int((E('c3', .55) - S('b2') + .15) * SR); bedx(a, lp(brown(n), 260) + bp(pink(n), 500, 1200) * .15, S('b2') - .15, .05)
    t = S('b2') + .1
    while t < WHO: put(a, np.sin(2 * np.pi * 1040 * t_axis(int(.1 * SR))) * np.hanning(int(.1 * SR)), t, .085); t += .92
    put(a, lay(thump(95, .3), whoosh(.35, 200, 900) * .3), S('b2') + .12, .46); put(a, creak(.5, 20, 34, 420), S('b2') + .3, .18); put(a, lay(thump(90, .2) * .7, (thump(85, .18) * .4, .28)), S('b2') + 1.0, .22); feet(a, S('b2') + .1, .1, 1.75, S('b2') + 1.3, .62, .26, 230)
    put(a, sob(.45, 330), Wd('b2', 8) + .1, .16); put(a, rustle(.3), Wd('b2', 5) + .2, .10); put(a, stomp(200), S('b3') - .02, .16); put(a, stomp(210), S('b3') + .16, .13); put(a, rustle(.3), S('b3') + .28, .28)
    put(a, sob(.35, 420), S('b4') + .05, .13); put(a, heart(), S('c1') - .1, .26); put(a, heart(), S('c1') + .65, .28); put(a, sob(.4, 300), S('c1') + .2, .08)
    put(a, lay(stomp(140), rustle(.3)), Wd('c1', 5) - .08, .24); put(a, lay(rustle(.18), (knock(1700) * .5, .12)), Wd('c1', 5) + .22, .22); put(a, giggle(1.3), S('c3') + .1, .12)
    put(a, boom(1.8, 42), WHO, .40); put(a, back(.5), WHO - .5, .16); put(a, tone([(0, 2900), (1.6, 2890)], 1.6, (1,)) * env(int(1.6 * SR), [(0, 0), (.5, 1), (1.6, 0)]), WHO + .3, .022)
    for i in range(4): put(a, stomp(230), E('c3', .08) + i * .25, .20)
    # night; pictures; the cookie; the shadow
    put(a, cricket(S('d2') - S('d1')), S('d1') - .1, .05); put(a, breath(), S('d1') + .3, .13); put(a, breath(), S('d1') + 1.4, .10); put(a, creak(.6, 8, 16, 260), S('d1') + 1.1, .13)
    ticks(a, S('d2') - .1, S('d3') - .2, .09); put(a, creak(.4, 10, 18, 320), S('d2', .7), .07)
    for t in (S('d3') + .1, S('d3') + 1.2, S('d4') + .3, SHD + .5): put(a, bird(), t, .09)
    put(a, crack_(), CK, .75); put(a, lay(knock(900) * .6, thump(210, .08) * .5), SETD, .32)
    for i in range(6): put(a, thump(120, .08), S('d4') + .2 + i * .17, .07)  # the dog's tail on the boards
    for i in range(8): put(a, thump(125, .08), SHD + .1 + i * .17, .11)
    put(a, lay(shimmer(), (shimmer() * .7, .3)), SHD + .12, .26); put(a, swish(.4), SHD + .32, .14)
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
