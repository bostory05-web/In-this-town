#!/usr/bin/env python3
"""Cuts the football and chess recordings (CC0, FSD50K) into audio/sfx. python clips.py <folder with <id>.wav>"""
import subprocess, sys, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'sfx')
C = {'ball1': (88499, 10.80, 11.25, 60), 'ball2': (88499, 14.01, 14.46, 60), 'ball3': (88499, 17.36, 17.80, 60), 'balldrop': (330523, 0, 1.2, 60), 'net1': (75536, 0, .30, 200), 'net2': (75544, 0, .44, 200), 'grassrun': (127955, .25, 2.2, 150),
     'grasswalk': (429802, .5, 5.2, 150), 'sizzle': (405756, 0, 5.0, 200), 'goalcrowd': (113698, 0, 5.2, 70), 'maracana': (369419, 0, 27.6, 70), 'crowdroar': (130568, 0, 19.2, 70), 'crowdclap': (410868, 0, 3.6, 90), 'crowdaww': (124996, 0, 2.0, 90), 'crowdlaugh': (324894, .5, 2.6, 120), 'chant': (426761, 0, 17.3, 80),
     'piece1': (327817, .04, .30, 120), 'piece2': (327817, .62, .92, 120), 'piece3': (327817, 2.10, 2.40, 120), 'piece4': (327817, 3.76, 4.06, 120), 'desk1': (250139, .30, .70, 60), 'desk2': (250139, 1.81, 2.25, 60), 'woodhit': (217391, .12, .60, 60),
     'pencil': (337089, 4.3, 9.6, 200), 'page': (211246, .55, 1.70, 150), 'news': (429508, 14.8, 16.1, 150), 'flutter': (382654, 15.2, 17.2, 150), 'flutter2': (382654, 6.75, 8.0, 150), 'clocktick': (418896, 0, 2.0, 150)}
if __name__ == '__main__':
    for n, (i, a, b, hp) in C.items():
        if not os.path.exists(f'{sys.argv[1]}/{i}.wav'): continue
        f = min(.02, (b - a) / 20); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', f'{sys.argv[1]}/{i}.wav', '-af', f'atrim={a}:{b},asetpts=N/SR/TB,highpass=f={hp},afade=t=in:d=0.002,afade=t=out:st={b-a-f*2}:d={f*2},aresample=48000', '-ac', '1', '-sample_fmt', 's16', f'{A}/{n}.flac'], check=True)
