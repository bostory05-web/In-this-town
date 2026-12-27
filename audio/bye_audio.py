#!/usr/bin/env python3
"""Nobody Says Goodbye. A goodbye is a tune that stops one note too early (do re mi ti ...), a hello is the note it was waiting for (do). Every "bye" leaves the ti hanging, the clock in the waiting room ticks and never tocks,
the first hello brings the do, the old lady gets the whole tune with strings, and the film ends on the ti again: nobody has said hello to the last man. A person who goes makes a pop that falls, one who comes home a pop that climbs.
Hits come after the last word of a line. Writes build/epbye/aud/mix.wav; NOMUSIC=1 writes mix_nomusic.wav."""
import os, sys; os.environ['EP'] = 'bye'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_kit import *
ASK = [72, 74, 76, 0, 79, 76, 74, 71]; ANS = [72, 74, 76, 0, 79, 77, 74, 72]; HC = [(48, 55, 64), (43, 50, 59), (45, 52, 60), (43, 53, 59)]; HA = [(48, 55, 64), (41, 53, 60), (43, 55, 62), (48, 55, 64)]
def tuneb(a, b, u, g, ins=box, gp=0.014, tr=0, start=0, ans=False, bass=0.0):
    t = a; i = start
    while t < b - 0.05:
        s = ANS if (ans and (i // 8) % 2) else ASK; c = (HA if (ans and (i // 8) % 2) else HC)[(i // 4) % 4]; n = s[i % 8]; n and mu.add(ins(hz(n + tr)), t, g)
        if gp and i % 4 == 0: [mu.add(strg(hz(k + tr), min(4 * u + 0.4, b - t + 0.35), 0.22, 0.45), t, gp) for k in c]
        if bass and i % 2 == 0: mu.add(pz(hz(c[0 if i % 4 == 0 else 1] + tr), 0.4), t, bass)
        t += u; i += 1
def tweet(t, g=0.012, f=2700, n=2):
    for k in range(n): q = np.arange(int(0.085 * SR)) / SR; fx.add(np.sin(2 * np.pi * (f * (1 + 0.08 * k) * q + 2600 * q ** 2 * (1 if k % 2 else -1))) * np.sin(np.pi * q / 0.085), t + 0.12 * k, g)
def gone(t, g=1.0, i=0): fx.add(X('cork', 0.95 + 0.07 * i, dur=0.4), t, 0.34 * g); fx.add(X('poof', 1.35 + 0.05 * i), t, 0.24 * g); slide(t + 0.02, 0.22, 900 * 1.06 ** i, 330 * 1.06 ** i, 0.030 * g)
def home(t, g=1.0, i=0): fx.add(X('cork', 1.25 + 0.08 * i, dur=0.4), t, 0.34 * g); fx.add(X('poof', 1.5), t, 0.20 * g); slide(t, 0.2, 380 * 1.1 ** i, 960 * 1.1 ** i, 0.030 * g)
def hello(t, g=0.055, n=84): mu.add(toy(hz(n)), t, g); mu.add(box(hz(n)), t, g * 0.8); mu.add(pz(hz(n - 24)), t, g * 0.8)
def tape(t, d=0.32, g=0.12): fx.add(X('zip', 0.8, dur=d), t, g); fx.add(X('scrape2', 2.0, dur=d, lo=1200), t, g * 0.6); land(t + d, 0.12)
def snooze(t, g=0.10): fx.add(X('snort1', 0.72, dur=0.62, fade=0.3, hi=1500), t, g); n = int(0.36 * SR); fx.add(filt(r.normal(size=n), 900, 2600) * np.sin(np.pi * np.linspace(0, 1, n)), t + 0.68, g * 0.10)
def dingd(t, g=0.13): ding(t, g)
day = lambda a, b, g=0.006: (birds(a, b, g), amb('wind', a, b, 0.012, 0.2, hi=800))
def wclock(a, b, g=0.10): [tock(a + 0.5 * k, g, 0.8) for k in range(int((b - a) / 0.5) + 1)]  # tick, tick, tick: never a tock
WR0, WR1 = S('room1'), S('hello1')
# ======== 1. nobody is allowed to say goodbye
G1 = w('r1', 8) + 0.1; day(0.0, S('home1')); tuneb(0.03, G1 - 0.3, 0.147, 0.046, toy, 0.012, bass=0.045); [fx.add(X('swish', 1.8), 0.08 + 0.15 * k, 0.02) for k in range(14)]
g_ = end('r1') + 0.02; gone(G1, 0.5); gone(g_, 0.95); mu.add(box(hz(83), 2.2), g_ + 0.02, 0.055); page(g_ + 0.10, 0.16, 1.2); [fx.add(X('paper', 1.4 + 0.2 * k, dur=0.25), g_ + 0.16 + 0.09 * k, 0.08) for k in range(5)]; fx.add(X('gasp', 1.3, dur=0.4), g_ + 0.10, 0.07); land(G1 + 0.62, 0.16); boing(G1 + 0.63, 0.018, 420, 0.25)
[fx.add(X('swish', 1.6), S('gone1') + 0.08 + 0.18 * k, 0.025) for k in range(6)]; tuneb(S('gone1') + 0.05, w('r2', 5) - 0.1, 0.19, 0.040, pz, 0.012, bass=0.03); TG = w('r2', 5) - 0.02; gone(TG, 0.55); land(TG + 0.29, 0.26, 'thud')
for i, d in enumerate((0.08, 0.24, 0.38, 0.52, 0.66, 0.82)): gone(S('gone2') + d, 0.62 if S('gone2') + d > end('r2') else 0.4, i); mu.add(pz(hz((71, 74, 77, 80, 83, 86)[i])), S('gone2') + d, 0.05)
fx.add(X('gasp', 1.1, dur=0.4), S('gone2') + 0.25, 0.05)
# ======== 2. so nobody ever goes home
creak(S('home1') + 0.05, 0.10); amb('crickets', S('home1'), S('party1'), 0.008, 0.2); tuneb(S('home1') + 0.05, S('party1') - 0.05, 0.27, 0.040, box, 0.016); tweet(S('home1') + 1.35, 0.018, 2500, 3); fx.add(X('strain', 1.1, dur=0.8, fade=0.4), S('home1') + 0.5, 0.02)
oomp = lambda a, b, u, g: [oom(a + u * k, (48, 55, 43, 55)[k % 4] - 12, g) for k in range(int((b - a) / u))]; oomp(S('party1') + 0.05, S('party2') + 0.05, 0.33, 0.055); tuneb(S('party1') + 0.05, S('party2') + 0.05, 0.33, 0.030, toy, 0); feet(S('party1') + 0.05, S('party2'), 0.33, 0.07); creak(S('party1') + 0.6, 0.06)
BL = S('party2') + 0.3; hiss(BL, 0.45, 0.10); fx.add(X('poof', 0.8), BL + 0.05, 0.16); slide(BL + 0.02, 0.5, 760, 300, 0.012); fx.add(X('snort2', 1.2, dur=0.4), end('b2') + 0.05, 0.09)
[snooze(S('plumb1') + 0.12 + 1.2 * k, 0.15) for k in range(2)]; amb('crickets', S('plumb1'), S('bus1'), 0.010, 0.15); tuneb(S('plumb1') + 0.05, S('bus1') - 0.05, 0.36, 0.034, box, 0.013); fx.add(X('mattress', 1.0, dur=0.4), S('plumb1') + 0.7, 0.06); fx.add(X('splat2', 1.4, dur=0.25), max(S('plumb1') + 1.24, end('b3') + 0.02), 0.16); boing(max(S('plumb1') + 1.26, end('b3') + 0.04), 0.022, 240, 0.3)
# ======== 3. the school bus
day(S('bus1'), S('teach1')); motor(S('bus1'), S('bus1') + 0.75, 0.10); brakes(S('bus1') + 0.25, 0.022, 0.45); door(S('bus1') + 0.6, 0.12); LJ = S('bus1') + 1.2; boing(LJ - 0.34, 0.018, 260, 0.3); land(LJ, 0.2); tuneb(S('bus1') + 0.05, w('c2', 3) - 0.1, 0.205, 0.046, toy, 0.014, bass=0.045)
BY = w('c2', 3); T_ = max(BY + 0.24, end('c2') + 0.02); [fx.add(X('swish', 1.7), S('bye1') + 0.05 + 0.2 * k, 0.022) for k in range(4)]; mu.add(box(hz(83), 2.4), T_, 0.07); gone(T_, 1.0); fx.add(X('gasp', 1.35, dur=0.4), T_ + 0.12, 0.09)
[fx.add(X('coinspin' if k else 'coin', 0.6, dur=1.0, fade=0.5), S('cap') + 0.2, 0.05) for k in (1,)]; land(S('cap') + 0.2, 0.14); amb('wind', S('cap'), S('drive') + 0.1, 0.03, 0.2, hi=900); pad(S('cap'), S('drive') + 0.1, (43, 50, 59, 65), 0.017, att=0.3, rel=0.1)
motor(S('drive'), S('teach1'), 0.16); horn(end('d2') + 0.02, 0.05, 0.34); fx.add(X('goat2', 1.9, dur=0.4), end('d2') + 0.42, 0.06); chase(S('drive') + 0.02, S('teach1') - 0.02, 0.105, 0.050, 2); fx.add(X('whoosh', 1.1), S('drive') + 0.6, 0.10); scream(end('d2') + 0.05, 0.4, 620, 0.030)
# ======== 4. everybody gives him tape
for i, (a, b) in enumerate((('teach1', 'teach2'), ('cops1', 'cops2'), ('plum1', 'plum2'))): chase(S(a), S(b) - 0.02, 0.112, 0.050, 1 + i); feet(S(a), S(a) + 0.4, 0.10, 0.10)
tape(S('teach2') + 0.02, 0.28, 0.10); land(S('teach2') + 0.32, 0.2); tape(end('e2') + 0.02, 0.2, 0.10); mu.add(pz(hz(50), 0.5), end('e2') + 0.05, 0.06); boing(end('e2') + 0.12, 0.018, 300, 0.2)
[tape(S('cops2') + 0.0 + 0.1 * k, 0.12, 0.07) for k in range(4)]; fx.add(X('whoosh', 1.5), S('cops2') + 0.0, 0.10); tape(end('e4') + 0.01, 0.18, 0.12); mu.add(pz(hz(51), 0.5), end('e4') + 0.05, 0.06)
[land(S('plum1') + 0.08 + 0.2 * k, 0.14) for k in range(4)]; amb('fire', S('plum1'), S('chair1'), 0.010, 0.2, hi=1500); fx.add(X('chew', 1.0, dur=0.5), S('plum1') + 0.1, 0.08); fx.add(X('coin', 0.8, dur=0.4), end('e6') + 0.02, 0.10); fx.add(X('snort2', 1.3, dur=0.4), end('e6') + 0.16, 0.10); mu.add(pz(hz(52), 0.5), end('e6') + 0.04, 0.055)
# ======== 5. he notices things
A_ = w('f1', 3); [fx.add(X('zip', 1.1 + 0.1 * k, dur=0.18), A_ + 0.05 + 0.14 * k, 0.05) for k in range(2)]; sneak(S('notice'), S('bell1') - 0.05, 0.205, 0.046); pad(S('notice'), S('bell1') + 0.1, (45, 52, 59), 0.013, att=0.6)
[(mu.add(box(hz(n), 1.6), S(k) + 0.04, 0.046), tock(S(k) + 0.02, 0.10, 0.7)) for n, k in ((79, 'chair1'), (77, 'chair2'), (71, 'chair3'))]; fx.add(X('clay', 1.6, dur=0.3), S('chair1') + 0.3, 0.04)
amb('crickets', S('bell1'), S('tea1'), 0.015, 0.2); pad(S('bell1'), S('tea1') + 0.05, (38, 45, 53, 57), 0.020, att=0.5, rel=0.2); [fx.add(X('bell', 1.25 + 0.03 * (k % 2), dur=0.35), S('bell1') + 0.2 + 0.12 * k, 0.09) for k in range(8)]; fx.add(X('olddoor', 1.25, dur=0.6, fade=0.3), S('bell1') + 0.80, 0.12); amb('wind', S('bell2'), S('tea1'), 0.034, 0.3, hi=900); mu.add(box(hz(71), 2.4), end('f3') + 0.04, 0.050); fx.add(X('gull', 0.5, dur=0.6, hi=900), end('f3') + 0.1, 0.02)
tuneb(S('tea1') + 0.05, S('follow') - 0.4, 0.29, 0.046, soft, 0.016); amb('flush', S('tea1') + 0.12, S('tea1') + 0.68, 0.030, 0.08, rate=1.9, lo=1200); amb('flush', S('tea1') + 1.22, S('tea1') + 1.64, 0.030, 0.08, rate=2.1, lo=1200); fx.add(X('clay2', 1.8, dur=0.3), S('tea2') + 0.05, 0.08); mu.add(soft(hz(71)), end('f4') + 0.08, 0.055)
# ======== 6. the little blue door
day(S('follow'), S('room1')); motor(S('follow'), S('stop') + 0.5, 0.11); feet(S('follow') + 0.05, S('stop') + 0.6, 0.155, 0.10); chase(S('follow') + 0.02, S('stop') + 0.0, 0.125, 0.042, 0); brakes(S('stop') + 0.12, 0.020, 0.38); fx.add(X('goat2', 1.9, dur=0.35), end('g1') + 0.02, 0.05)
pad(S('stop') + 0.4, S('nowhere') + 0.1, (48, 55, 62, 67), 0.016, att=0.5); amb('wind', S('nowhere'), S('behind') + 0.2, 0.045, 0.3, hi=900); pad(S('nowhere'), S('cough') + 0.1, (43, 50, 57, 65), 0.020, att=0.6); [mu.add(box(hz(n), 2.2), S('nowhere') + 0.1 + 0.3 * k, 0.040) for k, n in enumerate((79, 76, 74, 71))]; feet(S('behind'), S('behind') + 0.3, 0.12, 0.10)
CO = max(w('g4', 4) + 0.05, end('g4') + 0.02); [puff_(CO + d, 0.13, lambda u: 190 * (1.1 - 0.4 * u), 0.20, 300, 2200, 0, 0.5) for d in (0.0, 0.22)]; [fx.add(X('doorknock', 0.8, dur=0.2), CO + d, 0.16) for d in (0.0, 0.22)]; mu.add(pz(hz(47), 0.7), CO + 0.03, 0.06)
# ======== 7. the waiting room
fx.add(X('olddoor', 0.9, dur=0.8, fade=0.4), S('room1') - 0.05, 0.14); wclock(WR0 + 0.25, S('pop1') - 0.1); amb('wind', WR0, WR1, 0.010, 0.3, hi=500); pad(WR0 + 0.1, S('driver') + 0.05, (43, 50, 55, 59, 65), 0.022, att=1.0, rel=0.2); mur(WR0 + 0.2, S('driver'), 0.04); [fx.add(X('swish', 1.0), S('room2') + 0.36 + 0.03 * k, 0.04) for k in range(3)]; mu.add(box(hz(71), 2.0), end('h2') + 0.04, 0.055)
sneak(S('driver'), S('lady1') - 0.05, 0.166, 0.046, 0); [fx.add(X('swish', 0.9), S('mails') + d, 0.06) for d in (0.16, 0.52, 0.90)]; [mu.add(pz(hz(n), 0.5), S('mails') + d, 0.055) for n, d in ((55, 0.16), (52, 0.52), (47, 0.90))]; page(S('driver') + 0.44, 0.12, 1.3)
tuneb(S('lady1') + 0.1, S('lean') - 0.05, 0.31, 0.040, soft, 0.016); fx.add(X('clay2', 1.7, dur=0.3), S('lady1') + 0.2, 0.06); fx.add(X('slurp', 1.1, dur=0.4), end('h5') + 0.02, 0.10); [fx.add(X('strain', 1.0, dur=0.4, fade=0.2), S('lean') + 0.1, 0.05)]; fx.add(X('gasp', 0.95, dur=0.5), end('i2') + 0.02, 0.12); [mu.add(strg(hz(n), 0.65, 0.2, 0.06), S('lean') + 0.05, 0.022) for n in (43, 53, 59, 65, 71)]; mu.add(box(hz(83), 1.6), end('i2') + 0.05, 0.05)
# ======== 8. hello
H1 = end('j1') + 0.02; hello(H1, 0.085); [mu.add(strg(hz(n), 0.7, 0.03, 0.4), H1, 0.024) for n in (48, 55, 64, 72)]; PO = w('j2', 1) + 0.02; home(PO, 0.55); home(end('j2') + 0.02, 0.5, 2); shine(end('j2') + 0.03, 0.036); giggle(end('j2') + 0.08, 4, 700, 0.020); tuneb(S('pop1') + 0.1, S('mail1'), 0.16, 0.044, toy, 0.016, ans=True, bass=0.05, start=8)
for i in range(3): t = S(f'hi{i + 1}') + 0.16; home(t, 0.6, 2 * i); hello(t, 0.05, (84, 88, 91)[i])
home(end('j3') + 0.03, 0.7, 5); MA = max(w('j4', 2), 0); dingd(S('mail1') + 0.02, 0.06); rattle_ = [fx.add(X('doorknock', 1.4, dur=0.12), S('mail1') + 0.15 + 0.06 * k, 0.06) for k in range(int((MA - S('mail1') - 0.15) / 0.06))]; fx.add(X('slam', 1.0), MA, 0.16); flock(MA, S('stay1') + 0.1, 0.16); fx.add(X('rubble', 1.4, dur=1.2, fade=0.5, lo=300), MA + 0.02, 0.09); fx.add(X('whoosh', 0.8), end('j4') + 0.02, 0.14); boom(end('j4') + 0.02, 0.26, 50, 0.9); tuneb(S('mail1') + 0.05, S('stay1') - 0.1, 0.16, 0.048, toy, 0.016, ans=True, bass=0.05, start=0)
# ======== 9. not from you
wclock(S('stay1') + 0.1, S('bell') - 0.2, 0.14); amb('wind', S('stay1'), S('bell'), 0.014, 0.3, hi=500); pad(S('stay1') + 0.05, S('bell') - 0.05, (45, 52, 57, 60), 0.020, att=0.6, rel=0.3); [mu.add(soft(hz(n)), t, 0.055) for n, t in ((76, S('stay1') + 0.05), (74, S('stay1') + 0.5), (71, end('k1') + 0.04), (72, S('stay2') + 0.1), (74, w('k2', 2)), (71, end('k2') + 0.04))]
# ======== 10. two hundred kids
[dong(S('bell') + 0.12 + 0.42 * k, 0.17, 392, 1.2) for k in range(3)]; day(S('bell'), S('walk'), 0.006); chase(S('bell') + 0.05, S('mouths'), 0.115, 0.046, 3); mur(S('bell') + 0.3, S('mouths'), 0.10); [feet(S('kids1') + 0.02 * k, w('l2', 6), 0.13, 0.05) for k in range(3)]; [fx.add(X('swish', 1.2 + 0.1 * k), w('l2', 6) + 0.06 * k, 0.05) for k in range(4)]
pad(S('mouths'), S('yell') + 0.2, (43, 47, 53, 56, 62), 0.030, att=0.9, rel=0.06); fx.add(X('gasp', 0.8, dur=0.7), end('l3') - 0.1, 0.16); [mu.add(pz(hz(47 + k), 0.2), S('mouths') + 0.13 * k, 0.050) for k in range(10)]; feet(S('dash'), S('yell'), 0.085, 0.16)
YE = end('l4') + 0.03; fx.add(X('whoosh', 0.9), S('yell') + 0.02, 0.14); land(S('yell') + 1.35, 0.26); mu.add(box(hz(83), 1.0), YE, 0.05); boom(YE, 0.2, 48, 0.8); amb('wind', YE, end('m1'), 0.030, 0.1, hi=900); [tock(S('still1') + 0.42 + 0.07 * k, 0.09, 1.3) for k in range(3)]
CH = end('m1') + 0.02; hello(CH, 0.08); [mu.add(strg(hz(n), 0.75, 0.03, 0.4), CH, 0.028) for n in (48, 55, 60, 64, 72)]; shine(CH, 0.045); [scream(CH + 0.04 * k, 0.5, f, 0.016) for k, f in enumerate((520, 660, 780, 590))]; mur(CH - 0.1, S('walk') + 0.1, 0.20); [fx.add(X('flap', 1.4 + 0.1 * (k % 3), dur=0.12), CH + 0.09 * k, 0.05) for k in range(6)]
# ======== 11. forty years of practice
amb('crickets', S('walk'), S('prac1'), 0.016, 0.2); feet(S('walk') + 0.1, S('prac1'), 0.40, 0.09); tuneb(S('walk') + 0.05, S('prac1') - 0.05, 0.33, 0.050, soft, 0.019); pad(S('walk') + 0.8, S('prac1') + 0.1, (45, 52, 60), 0.010, att=0.8)
for i, k in enumerate(('prac1', 'prac2', 'prac3')): [mu.add(pz(hz(n), 0.4), S(k) + 0.04 + 0.15 * j, 0.052) for j, n in enumerate((60, 62, 64, 59))]; [fx.add(X('swish', 1.7), S(k) + 0.08 + 0.16 * j, 0.025) for j in range(3)]
fx.add(X('goat2', 1.9, dur=0.35), S('prac1') + 0.32, 0.05); boing(S('prac2') + 0.36, 0.022, 250, 0.25); mu.add(pz(hz(47), 0.6), end('n2') + 0.05, 0.055)
wclock(S('hello2') + 0.1, w('n3', 2) - 0.25, 0.11); amb('wind', S('hello2'), S('bunk'), 0.010, 0.3, hi=500); [mu.add(soft(hz(n)), S('hello2') + 0.10 + 0.26 * k, 0.050) for k, n in enumerate((72, 74, 76))]; HE = end('n3') + 0.04
[mu.add(soft(hz(n)), HE + 0.27 * k, 0.062) for k, n in enumerate((79, 77, 74))]; W2_ = end('n4') + 0.04; mu.add(soft(hz(72), 3), W2_, 0.085); hello(W2_, 0.05); [mu.add(strg(hz(n), W2_ - HE + 0.1, 0.4, 0.2), HE, 0.026) for n in (43, 53, 57, 62)]; [mu.add(strg(hz(n), 1.1, 0.06, 0.6), W2_, 0.032) for n in (48, 55, 60, 64, 67)]; shine(W2_ + 0.02, 0.036); giggle(W2_ + 0.10, 3, 600, 0.024); fx.add(X('clay2', 1.8, dur=0.3), W2_ + 0.2, 0.08)
# ======== 12. he has my shoes
[snooze(S('bunk') + 0.12 + 1.2 * k, 0.14) for k in range(1)]; creak(S('bunk') + 0.5, 0.14); creak(end('o1') + 0.02, 0.24); amb('crickets', S('bunk'), S('empty'), 0.010, 0.2); [mu.add(pz(hz(n), 0.4), S('bunk') + 0.05 + 0.2 * k, 0.050) for k, n in enumerate((48, 55, 52, 55, 48, 55, 52, 47))]
wclock(S('empty') + 0.2, D - 0.75, 0.13); amb('wind', S('empty'), D, 0.018, 0.4, hi=500); pad(S('empty') + 0.05, S('shoes') + 0.05, (45, 52, 57, 60), 0.020, att=0.8, rel=0.2); [mu.add(box(hz(n), 2.4), t, 0.050) for n, t in ((72, S('empty') + 0.2), (74, S('empty') + 0.62), (76, S('empty') + 1.04), (71, end('o2') + 0.05))]
[land(S('shoes') + d, 0.07) for d in (0.12, 0.70)]; mu.add(pz(hz(47), 0.8), end('o3') + 0.04, 0.075); boom(end('o3') + 0.04, 0.22, 42, 1.2); pad(S('shoes') + 0.05, S('last'), (41, 48, 56, 59), 0.022, att=0.5, rel=0.1); [mu.add(box(hz(n), 2.4), S('who') + 0.1 + 0.42 * k, 0.044) for k, n in enumerate((72, 74, 76, 79))]
page(S('last') - 0.10, 0.10, 1.1); [mu.add(box(hz(n), 1.6), t, 0.055) for n, t in ((76, S('last') + 0.02), (74, S('last') + 0.25), (71, S('last') + 0.50))]
master(loud=-15)
