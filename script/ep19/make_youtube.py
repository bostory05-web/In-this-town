#!/usr/bin/env python3
"""Fill the Ep19 YouTube copy: @id@ = when that line's chapter starts, @DUR@ = the length."""
import json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = open(os.path.join(ROOT, 'film/js/ep19/timing.js')).read()
q = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import {readFileSync} from 'fs'; const m = await import('data:text/javascript,' + encodeURIComponent(readFileSync('film/js/ep19/timing.js', 'utf8'))); console.log(JSON.stringify({T: m.T, D: m.DURATION}))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
ts = lambda s: f'{int(s // 60)}:{int(s % 60):02d}'
out = re.sub(r'@(\w+)@', lambda m: ts(q['D']) if m[1] == 'DUR' else ts(max(0, q['T'][m[1]][0] - 0.1)), open(os.path.join(ROOT, 'script/ep19/youtube_template.md')).read())
open(os.path.join(ROOT, 'output/Lost_Legends_Episode_019_youtube.md'), 'w').write(out)
print('\n'.join(l for l in out.split('\n') if re.match(r'\d+:\d\d ', l)))
