#!/usr/bin/env python3
"""Script of the trading explainer (spotlight pictogram style). Writes narration.json; hold = pause BEFORE the line."""
import json, os
L = [
 ('a1', 0.00, 'Anyone can open a trading account in five minutes.'),
 ('a2', 0.30, 'But most people who day trade lose money, because of one mistake.'),
 ('a3', 0.35, 'They think trading is about being right.'),
 ('b1', 0.35, 'You can win nine trades in a row, and lose everything on the tenth.'),
 ('c1', 0.75, 'In one study, ninety seven percent of persistent day traders lost money.'),
 ('c2', 0.40, 'So how do you stay in the game?'),
 ('d0', 0.30, 'You follow three simple rules.'),
 ('d1', 0.30, 'Rule one. Never risk more than one percent on a trade.'),
 ('d2', 0.25, 'Lose ten in a row, and you still have ninety percent.'),
 ('e1', 0.40, 'Rule two. Choose your exit before you enter.'),
 ('f1', 1.45, 'Rule three is the one everyone skips.'),
 ('f2', 0.25, 'Make your wins bigger than your losses.'),
 ('f3', 0.25, 'Then you can be wrong six times out of ten, and still grow.'),
 ('g1', 0.6, 'A year from now, only one of these accounts is still open.'),
 ('g2', 0.35, 'So protect your money first, because'),  # runs into a1: the video loops
]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'narration.json')
json.dump({'lines': [{'id': i, 'who': 'narrator', 'hold': h, 'text': t} for i, h, t in L]}, open(out, 'w'), indent=1)
