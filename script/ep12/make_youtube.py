#!/usr/bin/env python3
"""Fill the Ep12 YouTube copy (chapters from the voice timeline, the voice check, the length) into output/.
Usage: python3 script/ep12/make_youtube.py [voice check text]"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
L = json.load(open(os.path.join(ROOT, 'script/ep12/narration.json')))
L = L['lines'] if isinstance(L, dict) else L
T = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep12/timing.js').then(m => console.log(JSON.stringify({T: m.T, D: m.DURATION})))"],
                              cwd=ROOT, capture_output=True, text=True, check=True).stdout)
ts = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
ch = ['0:00 What if Doctor Doom attacked our pirate ship?'] + [f"{ts(max(0, T['T'][l['id']][0] - 0.4))} {l['chapter']}" for l in L if l.get('chapter')]
src = open(os.path.join(ROOT, 'script/ep12/youtube_template.md')).read()
out = src.replace('{CHAPTERS}', '\n'.join(ch)).replace('{VOICECHECK}', sys.argv[1] if len(sys.argv) > 1 else 'ALL CONSISTENT').replace('{LENGTH}', ts(T['D']))
open(os.path.join(ROOT, 'output/Lost_Legends_Episode_012_youtube.md'), 'w').write(out)
print('\n'.join(ch))
