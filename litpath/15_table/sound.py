#!/usr/bin/env python3
"""Sound of "They only came when he won": a small piano alone, a party that is too loud, then the same small piano, not alone any more."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if std(t, n, v, p): continue
    if n == 'msg': mu.add(t, bell(81, .7), .2, .1, .2); mu.add(t + .11, bell(76, .9), .2, .1, .2)
    elif n == 'scratch': [fx.add(5.15 + i * .13, S('pencil', .1 + .1 * (i % 4), .22 + .1 * (i % 4), 1.3), .4, .1) for i in range(6)]
    elif n == 'win': fx.add(t, S('poof'), .5); fx.add(t, S('crowdclap', 0, 2.5), .16, 0, .3); [mu.add(t + .09 * i, bell(m, 1.4), .15, .2 * (-1) ** i, .4) for i, m in enumerate((72, 76, 79, 84, 88))]
    elif n == 'runin': [fx.add(t + i * .17, S(f'step{i % 4 + 1}', pitch=1.1), .3 * v, .5 - .12 * i) for i in range(5)]
    elif n == 'party': fx.add(t, S('crowdlaugh', 0, 2.1, 1.05, .2, .5), .3, .1, .3); fx.add(t + 2.4, S('crowdlaugh', 0, 2.1, .93, .2, .5), .24, .2, .3); fx.add(t + 4.6, S('crowdlaugh', .4, 2.1, 1.1, .2, .5), .16, .2, .3); [fx.add(t + .5 + i * .8, S('chew', 0, .5), .12, .3) for i in range(6)]
    elif n == 'stopm': fx.add(t, S('twang', pitch=.8), .3, 0, .3); fx.add(t + .1, S('coinspin', 0, 1.6, 1., .01, .3), .22, -.2, .3)
    elif n == 'chairm': fx.add(t, S('scrape', 0, .45, .9, .03, .1), .16 * v, .2); fx.add(t + .3, S('desk1'), .3 * v, .2)
    elif n == 'chain': fx.add(t, S('chain', 0, .45), .35 * v, -.2)
    elif n == 'lampoff': fx.add(t, S('drawer', 0, .3), .5, -.2, .3); fx.add(t + .02, S('thud', pitch=.8), .5, -.2, .4)
    elif n == 'match': fx.add(t, S('ignite', 0, .9), .55, .5, .3); am.add(t, S('fire', 0, 9., 1., .5, 1.), .02)
# alone
LONE = ((0, 72), (.75, 71), (1.5, 67), (2.25, 64), (3., 65), (3.75, 64), (4.5, 60))
mel(.1, LONE, .24, 2.4); pad(0, 5.6, (45, 52, 57), .05, .8, .8); [mu.add(q, piano(m, 2.4), .14, 0, .5) for q, m in ((.1, 45), (1.6, 41), (3.1, 43), (4.6, 45))]
for i, q in enumerate(np.arange(5.15, 6.7, .125)): mu.add(q, drum(90 + 5 * i, 50, .15), .14 + .02 * i)
# rich
for b in range(17):
    q = 6.75 + b * .5; r = (36, 36, 41, 43)[b // 2 % 4]; mu.add(q, bass(r, .24), .4, 0, .04); mu.add(q + .25, bass(r + 7, .2), .3, 0, .04); kick(q, .8); mu.add(q + .25, drum(320, 180, .09), .3, .1, .1); [mu.add(q + .25, pluck(r + k, .22), .13, .25 * (-1) ** b, .1) for k in (24, 28, 31)]
mel(6.75, [(b * .5 + d, m) for b in range(0, 16, 4) for d, m in ((0, 84), (.25, 84), (.5, 88), (1., 91), (1.5, 88))], .13, .6)
# poor
mu.add(15.4, piano(41, 3.), .3, 0, .5); [mu.add(16.4 + .9 * i, piano(m, 2.), .17, 0, .5) for i, m in enumerate((69, 68, 64))]; mel(18.4, LONE, .22, 2.2); pad(18.3, 5., (45, 52, 57), .06, .8, .5)
# not alone
pad(25.6, 3.2, (53, 57, 60), .07, .8, .8); mel(25.75, ((0, 72), (.5, 76), (1., 79), (1.5, 76), (2., 81), (2.6, 79)), .22, 2.4)
warm(28.75, ('F', 'C'), 1.45, .9); mel(28.75, ((0, 77), (.7, 76), (1.45, 79), (2.2, 76)), .2, 2.2)
warm(32.85, ('F', 'G', 'C'), 1.05, 1.2); mel(32.85, ((0, 81), (.52, 83), (1.05, 86), (1.57, 83), (2.1, 84)), .26, 2.4)
finish(gm=.36)
