#!/usr/bin/env python3
"""Short "In This Town: The Knock": soundtrack. Rain on the house until "Then, nothing." - and then it is really silent. The music is one small tune on a music box (D minor): what
the Mom at the stove hums. It is warm in the kitchen, cold when we know her, and it plays once in major when the cake is on the step."""
import os; os.environ['EP'] = 'knock'
from town_audio import *
POUND, KNOCK, BANG = [0.12, 0.42, 0.72, 1.26, 1.5, 1.74], [S('b3') - x for x in (.89, .62, .35)], [S('c1') + x for x in (-.42, -.2, .45, 1.04, 1.24, 1.44, 1.64)]  # as in shots.js
LOCK, GONE, SHUT = Wd('c2', 5) + .02, Wd('c3', 4) - .09, Wd('f2', 3) - .12 + .74
HUM = [(74, 1), (77, 1), (76, 1), (74, 1.5), (69, 1.5), (70, 1), (74, 1), (73, 1), (74, 3)]; SUN = [(74, 1), (78, 1), (76, 1), (74, 1.5), (69, 1.5), (71, 1), (74, 1), (73, 1), (74, 3)]
def hum(m, t0, beat, gain, notes=HUM, inst=music_box, oct_=0, upto=99):
    t = t0
    for k, l in notes[:upto]: m.add(inst(hz(k + oct_), 1.8), t, gain); t += l * beat
def score(m, P):
    # the rule: a low hold, three cold notes
    bow(P, 0, S('b1') - .1, (38, 50, 57), .11, att=.5, bright=800); P.add(felt(hz(38), 4), .05, .2); P.add(felt(hz(62), 3), Wd('a1', 7), .14); P.add(felt(hz(61), 3), Wd('a1', 9), .14); m.add(boom(2.0, 44), S('a2', .55), .22); hum(m, S('a2') + .2, .34, .05, upto=5)
    # the kitchen: her tune, warm, with plucks under it
    hum(m, S('b1') - .05, .36, .075); bow(P, S('b1') - .1, KNOCK[0] - .15, (50, 57, 62, 65), .09, att=.4, rel=.25, bright=1300)
    for i, k in enumerate((50, 57, 62, 57, 46, 53, 58, 53)): P.add(pizz(hz(k), .5), S('b1') + i * .36, .10)
    # the voice at the door
    P.add(felt(hz(38), 4), KNOCK[2] + .22, .16); bow(P, S('b3') - .1, S('b4') + .2, (50, 57, 65), .085, att=.5, bright=900); bow(P, S('b4'), S('c1') - .2, (49, 50, 56, 62), .10, att=1.2, rel=.4, bright=1200)
    m.add(boom(2.6, 38), Wd('b4', 6), .34); hum(m, S('b5') + .1, .42, .06, upto=6); m.add(boom(2.0, 41), Wd('b5', 5), .26)
    # the night: a pulse under the knocking
    t = S('c1') - .1
    while t < LOCK - .1: P.add(pluck_bass(hz(38 if int(t * 5) % 3 else 41), .5), t, .15); t += .31
    bow(P, S('c1') - .15, LOCK, (50, 56, 62, 65), .12, att=.3, rel=.2, bright=1500); m.add(boom(2.2, 40), LOCK, .32); bow(P, S('c3') - .3, GONE, (46, 53, 58, 62), .11, att=.4, rel=.05, bright=1000)
    for i, k in enumerate((74, 70, 69)): P.add(felt(hz(k), 2.4), S('c3') - .2 + i * .42, .15)
    cut(m, GONE); cut(P, GONE)  # Then, nothing.
    # the morning: the same tune in major
    hum(P, S('d1') - .1, .40, .15, SUN, felt); hum(m, S('d1') - .1, .40, .03, SUN); bow(P, S('d1') - .1, S('d2') + .9, (50, 57, 62, 66), .10, att=.7, bright=1500); bow(P, Wd('d2', 4) - .1, S('e1') - .05, (43, 55, 59, 62), .12, att=.4, rel=.3, bright=1600)
    # the dog knew: the pulse again, very low; the eyes; the wrong one
    for i in range(6): P.add(pluck_bass(hz(38), .6), S('e1') + i * .36, .14)
    bow(P, S('e1') - .05, S('e3'), (37, 38, 50), .11, att=.4, rel=.2, bright=700); hum(m, S('e2') + .05, .40, .055, upto=4); m.add(boom(2.4, 37), Wd('e2', 6), .36)
    bow(P, S('e3') - .1, S('f1') + .2, (50, 53, 57, 64), .13, att=.25, rel=.5, bright=1500); P.add(felt(hz(65), 3), S('e3'), .16); P.add(felt(hz(64), 3), S('e3', .6), .16)
    # right behind me: only a trembling string; her tune once more, unfinished
    m.add(strings([hz(k) for k in (38, 50, 51, 57)], SHUT - S('f1') + .1, att=1.0, rel=.08, bright=1500, trem=7), S('f1') - .1, .16); hum(m, S('f2') - .1, .30, .055, upto=6)
    m.add(boom(2.6, 34), SHUT, .42); hum(m, SHUT + .75, .30, .07, upto=4)
def fx(a):
    # the rain: loud on the step, dull in the house, gone at "nothing"
    out = [(0, Wd('a1', 7) - .12), (S('b3') - .1, S('b4') - .06), (Wd('c1', 4) - .14, S('c2') - .1)]; ins = [(Wd('a1', 7) - .12, S('b3') - .1), (S('b4') - .06, Wd('c1', 4) - .14), (S('c2') - .1, GONE)]
    for t0, t1 in out: rain(a, t0, t1, .16)
    for t0, t1 in ins: rain(a, t0, t1, .10, inside=True)
    for t, g in ((.86, .55), (S('b5') + .62, .34), (S('c1') + .10, .30), (Wd('c3', 4) - .16, .30)): put(a, thunder_(), t, g)
    for t in POUND: put(a, doorknock(1.3), t, .62)
    put(a, handle(9, .8), Wd('a1', 7) - .05, .32); put(a, handle(6, .5), Wd('a1', 9), .24); put(a, squeak(), Wd('a1', 7) + .55, .08); put(a, swish(.3), S('a2') + .1, .14); put(a, swish(.5), S('a2') + .55, .12); put(a, spoon(), S('a2', .85), .12)
    # the kitchen
    bubble(a, S('a2') + .8, S('a2') + 1.6, .05); bubble(a, S('b1') - .1, KNOCK[0], .06); ticks(a, S('b1'), KNOCK[0] - .1, .05)
    for t in (S('b1') + .1, S('b1') + .55, S('b1') + 1.3, S('b1') + 1.72, S('b2') + .1): put(a, scratch(), t, .08)
    for t in (S('b1') + .8, S('b1') + 1.6): put(a, spoon(), t, .09)
    for t in KNOCK: put(a, doorknock(1.6, 138), t, .85)
    for t in (8.78, 9.02): put(a, bark(430), t, .30)
    put(a, scratch(.1), 8.42, .10); put(a, creak(.5, 18, 40, 480), 8.72, .16)
    put(a, scrape(.25, 800, 3000), S('b3') - .06, .08); put(a, sob(.35), S('b3', .52), .07)
    for i in range(2): put(a, stomp(170), S('b4') + .15 + .34 * i, .15)
    put(a, creak(.7, 9, 22, 260), Wd('b4', 4) - .1, .26); put(a, flat(np.asarray(thump(50, .4))), Wd('b4', 6), .4); heartbeat_(a, Wd('b4', 6) + .4, S('c1') - .2, .30)
    put(a, creak(.5, 30, 70, 700), Wd('b5', 5) + .1, .16)
    # the night
    for i, t in enumerate(BANG): g = .22 if i == 2 else .62; put(a, doorknock(2.0, 128), t, g); put(a, handle(3, .15), t + .03, g * .35)  # (loud before and after the words, soft under them)
    for t in [S('c1') + x for x in (1.1, 1.38, 1.66)]: put(a, bark(455), t, .26)
    for t in (S('c1', .55), S('c1', .74)): put(a, sob(.5), t + .1, .09)
    put(a, scrape(.5, 400, 1800), Wd('c1', 6), .10); put(a, creak(.35, 20, 40, 420), S('c2') - .05, .14); put(a, handle(4, .4), S('c2') + .1, .10); put(a, clack(), LOCK - .02, .80)
    for t in (S('c3') - .25, S('c3', .22), S('c3', .42)): put(a, sob(.55, 330), t, .15)
    put(a, whine(.5), S('c3', .3), .08)
    # the morning
    for t in (GONE + .55, S('d1') + .2, S('d1', .5), S('d1', .9), S('d2', .2)): put(a, bird(), t, .10)
    put(a, clack(1400), S('d1') - .30, .30); put(a, creak(.9, 14, 36, 500), S('d1') - .04, .32); feet(a, S('d1') + .45, 0, .8, S('d1') + 1.15, .4, .18); put(a, flaps(8, .7), S('d1') + .5, .10); put(a, jingle(), S('d1') + .7, .08); put(a, rustle(.3), S('d2') + .3, .13)
    t = Wd('d2', 4) - .1; put(a, back(), t - .5, .18); rain(a, t, S('e1') - .1, .15, f=.08); feet(a, t, .2, 1.7, t + 1.0, .75, .22, 200); put(a, jingle(), t + .9, .10)
    # the dog; the eyes; the hand
    put(a, growl(1.5), S('e1') - .02, .42); put(a, bark(400), S('e1') + .36, .30); put(a, bark(400), S('e1') + .88, .30)
    for i in range(5): put(a, knock(1900 + 300 * rng.random()), S('e1') + 1.0 + i * .13, .09)
    bubble(a, S('e2') - .1, S('e3') - .1, .07); ticks(a, S('e2'), S('e3') - .1, .07, .42); put(a, spoon(), S('e2') + .3, .10); put(a, creak(.8, 26, 60, 640), S('e2') + .45, .16)
    heartbeat_(a, S('e3'), S('f2'), .30); put(a, sob(.4), S('e3', .75), .12)
    for i in range(4): put(a, creak(.28, 14, 26, 300 + 25 * i), S('f1') + .05 + i * .38, .22); put(a, stomp(120), S('f1') + .1 + i * .38, .14)
    put(a, rustle(.25), S('f2') - .02, .15); put(a, flat(thump(120, .14)), S('f2') + .3, .30)
    put(a, whoosh(.45, 250, 1400), SHUT - .5, .26); put(a, creak(.45, 24, 60, 420), SHUT - .55, .26); put(a, lay(stomp(150), rustle(.2)), SHUT - .28, .28); put(a, slam(), SHUT, 1.0); put(a, clack(1300), Wd('f2', 3) - .12 + .98, .50); put(a, clack(1150), Wd('f2', 3) - .12 + 1.28, .55); put(a, bark(440), Wd('f2', 3) + 1.38, .26); put(a, bark(440), Wd('f2', 3) + 1.63, .26); put(a, whine(.6), Wd('f2', 3) + 1.95, .13); put(a, bird(), DUR - .5, .06)
def heartbeat_(a, t0, t1, g):
    t = t0
    while t < t1: put(a, thump(56, .28), t, g); put(a, thump(52, .24), t + .17, g * .7); t += .62
main(score, fx)
