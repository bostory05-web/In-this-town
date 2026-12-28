import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def growl(t, v=1., p=.62): fx.add(t, F(S('snort2', pitch=p), 1500), .55 * v, R.uniform(-.4, .4), .3); fx.add(t + .25, F(S('snort1', pitch=p * .95), 1300), .5 * v, R.uniform(-.5, .5), .3)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'growl': growl(t, v)
    elif n == 'swingt': fx.add(t, S('whoosh2', pitch=.9), .55); fx.add(t + .05, S('ignite', 0, .7, 1.2, .02, .4), .4)
    elif n == 'yelp': fx.add(t, S('punch', 0, .3, .9), .55); fx.add(t + .04, S('grunt', 0, .4, 1.75), .28 * v); fx.add(t, S('sizzle', 0, .6, 1.1, .01, .4), .15)
    elif n == 'howl':
        for a, q, pan in ((0, 57, -.6), (.7, 60, .5), (1.2, 55, .1)): 
            m = int(1.8 * 44100); 
            try: fx.add(t + a, F(S('wind', 0, 1.8, 1.6 + .1 * a, .4, .8), 1200), .10, pan, .5)
            except Exception: pass
        growl(t + .4, .7, .55)
    elif n == 'blaze': fx.add(t, S('ignite', 0, 1.8, .7, .01, .8), .8 * v); fx.add(t, S('boomfar', pitch=1.2), .45 * v); fx.add(t + .1, S('gale', 0, 1.4, 1.1, .1, .9), .16 * v)
    elif n == 'logs': [fx.add(t + .07 * i, S('clay', 0, .25, .8 + .08 * i), .4 * v, R.uniform(-.2, .2), .1) for i in range(4)]
    elif n == 'stickin': fx.add(t, S('step2', pitch=.9), .3); fx.add(t + .03, S('clay', 0, .2, 1.1), .3, -.3, .1); mu.add(t + .05, piano(79, 1.), .08, -.3, .4)
    elif n in ('snowrun', 'snowwalk'):
        for i, q in enumerate(np.arange(0, p, .21 if n == 'snowrun' else .36)): std(t + q, 'snowstep', .8 if n == 'snowrun' else .6, i)
    elif n == 'pack': [fx.add(t + q, F(S('runheavy', 0, .3, R.uniform(.9, 1.2)), 1800), .28, R.uniform(-.6, .2), .2) for q in np.arange(0, p, .13)]; growl(t + .5, 1.); growl(t + 1.1, .9, .7)
    elif n == 'climb': fx.add(t, S('strain', 0, 1., 1.1), .2); fx.add(t, S('creaks', 0, .8, 1.2, .02, .3), .2)
    elif n == 'snap': fx.add(t, S('chew2', 0, .3, .8), .5); fx.add(t, S('clay', 0, .2, 1.4), .5); growl(t + .1, .9, .7)
    elif n == 'out': fx.add(t, S('sizzle', 0, 1.4, .8, .01, .9), .4); fx.add(t, S('wind', 0, 1.6, .8, .2, .9), .3)
    elif n == 'heart': [(mu.add(t + a, drum(62, 40, .3), .5), mu.add(t + a + .22, drum(56, 38, .3), .35)) for a in (0, .8, 1.6)]
    elif n == 'dig': [fx.add(t + .16 * i, S('grasswalk', .1 + .2 * i, .28 + .2 * i, .9), .4, -.2, .1) for i in range(6)]; [fx.add(t + .15 + .075 * i, S('clay', 0, .15, .9 + .04 * i), .26, -.3 + .04 * i, .1) for i in range(12)]; [mu.add(t + .15 + .075 * i, piano([67, 69, 71, 74][i % 4] + 12 * (i // 4), .8), .05 + .003 * i, -.2, .4) for i in range(12)]
    elif n == 'strike': fx.add(t, S('clash3', 0, .3, 1.5, .001, .2), .45, 0, .1); fx.add(t + .01, S('scrape', 0, .15, 1.6), .3)
    elif n == 'whine': [fx.add(t + a, S('grunt', 0, .4, 1.9), .07, pan, .4) for a, pan in ((0, -.6), (.9, .6))]; fx.add(t + .3, S('gale', 0, 2.2, .9, .5, .9), .08)
    elif n == 'morning': [mu.add(t + a, piano(q, 2.), .08, pan, .5) for a, q, pan in ((0, 79, -.3), (.3, 83, .2), (.6, 86, .4), (.9, 91, 0))]
    elif n == 'fireb': fx.add(t, S('fire', .5, .5 + p, 1., .05, .1), .22 * v, 0, .05)
    else: std(t, n, v, p)
bed('wind', 0, 35, .06, 900, 1.)
s = Song(96, 40)  # e minor
s.hit(.62, 0, 112); s.low(0, [0], 'cello', 96, 0, 1); s.ost(.0, [0], 'str', 84, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.hit(2.4, 5, 100); s.pads(2.4, [5], 'choir', 62, 1)
s.hit(5.75, 2, 104); s.drums(4.9, 1, 'trap', 92); s.ost(4.8, [2, 6], 'pizz', 90, 1, 2, (0, 7, 4, 7, 2, 7, 4, 1)); s.low(4.8, [2, 6], 'cello', 94, 0, 2); s.tune(4.9, [(0, 1, 7), (1, 1, 8), (2, 2, 9), (4.7, 1.3, 8), (6, 2, 6)], 'clean', 74, 1)
s.drums(10.4, 1, 'epic', 100); s.ost(10.4, [0], 'str', 94, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.low(10.4, [0, 5], 'cello', 100, 0, 2); s.hit(12.1, 0, 100)
s.drums(13.45, 1, 'epic', 106); s.ost(13.4, [5], 'str', 96, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4)); s.tune(13.5, [(0, 1, 7), (1, 1, 8), (2, 2.2, 9)], 'horn', 94, 1); s.swell(14.8, 15.9, 5, 'trem', 1)
s.pads(16.6, [3], 'choir', 58, 1, 2.7); s.tune(16.7, [(0, 1.5, 7), (1.5, 1.5, 5), (3, 1.6, 4)], 'cello', 84, 1); s.arp(20.9, [2], 'bell', 50, 1, (0, 4, 7, 9)); s.roll(23.2, 24.72, 26, 122); s.swell(22.8, 24.72, 4, 'trem', 1)
s.hit(24.75, 5, 124); s.full(24.75, [5, 2, 6, 0], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 2, 6), (8, 1.5, 7), (9.5, .5, 8), (10, 2, 9), (12, 1, 11), (13, 3, 9)], .97); s.pads(34.75, [2], 'choir', 84, 1, .3)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
