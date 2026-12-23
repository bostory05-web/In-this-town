#!/usr/bin/env python3
"""The six 45-second "In this town..." Shorts (the viewer, Dec 2026: "do the video 45sec each"). One place for the words: this writes script/ep<name>/narration.json
(captions, pauses) and script/ep<name>/adam.json (the same words with acting directions; every scene is recorded in one request).
Per line: id, pause before it, acted text. {n} in front of a word = that much silence in all before the word (a hit sits there)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = {'voice': 'Adam', 'voice_id': 'pNInz6obpgDQGcFmaJgB', 'model': 'eleven_v4', 'stability': 0.4, 'similarity_boost': 0.8}
S = {}
S['knock'] = ('The Knock', 1.6, {
 'rule': [('a1', .05, "[hushed, ominous] In this town, if your mom knocks at night, you never open the door."),
          ('a2', .15, "[low, serious] Because Mom is already home.")],
 'night': [('b1', .3, "[remembering, warm] I was nine. Mom was making dinner."),
           ('b2', .2, "[tense, low voice] Then, three knocks."),
           ('b3', 1.0, "[softly, pleading, like a mother through a door] Sweetie? It's Mom. I forgot my key."),
           ('b4', .2, "[scared, whispering] It was her voice. {.35}But Mom was right behind me."),
           ('b5', .2, "[quiet, uneasy] Don't open it, she said. {.3}And she smiled.")],
 'lock': [('c1', .5, "[tense] The knocking got louder. {.4}[pleading, trembling] Please, baby. It's so cold."),
          ('c2', .2, "[frightened, low voice] So I locked the second lock."),
          ('c3', .55, "[quietly, sad] She cried all night. {.4}Then, nothing.")],
 'morning': [('d1', .6, "[softly, puzzled] In the morning, there was a cake on the step."),
             ('d2', .25, "[slowly realizing, voice trembling] It was my birthday. Mom had gone out to get it."),
             ('e1', .3, "[stunned, low voice] The dog knew. He never went near the kitchen."),
             ('e2', .2, "[whispers, horrified] And the thing at the stove never blinked."),
             ('e3', .3, "[heartbroken, holding back tears] I locked out the wrong one."),
             ('f1', .45, "[whispers, terrified] Then, right behind me, she said:"),
             ('f2', .4, "[calm, sweet, chilling] Close the door, sweetie. {.3}It's cold.")]})
S['lie'] = ('One Lie', 2.0, {
 'rule': [('a1', .05, "[mysterious, low] In this town, every time you lie, somebody forgets you."),
          ('a2', .25, "[light, a little guilty] I told my teacher the dog ate my homework."),
          ('a3', .15, "[uneasy] The next day, she asked me my name."),
          ('a4', .2, "[light] I told my best friend I loved his haircut."),
          ('a5', .15, "[hurt, quiet] He gave my seat away.")],
 'truth': [('b1', .3, "[firm] So I stopped lying. One whole year."),
           ('b2', .35, "[low, heavy] Then the doctor came out, and nobody was smiling."),
           ('b3', .25, "[tenderly] My little sister held my sleeve. She was five."),
           ('b4', .2, "[softly, like a small worried child] She said, are you going to be okay?")],
 'last': [('c1', .55, "[quietly, holding back tears] So I told one last lie."),
          ('c2', .5, "[gently, brave, voice trembling] I'm going to be fine."),
          ('c3', .6, "[softly] She smiled. {.5}Then she looked up at me, and said: {.45}who are you?")],
 'after': [('d1', .9, "[calm, sad] She doesn't cry at night. She doesn't miss me."),
           ('d2', .25, "[quietly] In all her pictures, there is just an empty space."),
           ('d3', .3, "[warm, moved] But every day, she breaks her cookie in half."),
           ('d4', .4, "[whispers, moved to tears] And she doesn't know why.")]})
S['mirror'] = ('Ten Seconds Early', 2.2, {
 'rule': [('a1', .05, "[mysterious, quick] In this town, your reflection is ten seconds ahead of you."),
          ('a2', .15, "[playful] If it ducks, you duck."),
          ('a3', .3, "[playful, faster] If it jumps, you jump."),
          ('a4', .3, "[confident] I was twelve, and nothing could ever hurt me.")],
 'shop': [('b1', .25, "[warm] Then I walked past the toy shop with my little brother."),
          ('b2', .2, "[frozen, whispering] And in the window, {.3}I was alone.")],
 'count': [('c1', .45, "[tense, low voice, fast] Ten seconds. I looked at him. I looked at the street."),
           ('c2', .2, "[tense, faster] Five seconds. Nothing. Nobody."),
           ('c3', .25, "[breathless] Then I looked up."),
           ('c4', .3, "[urgent] I pushed him as hard as I could."),
           ('c5', .9, "[out of breath, relieved] The sign missed him.")],
 'end': [('d1', .3, "[relieved, half laughing] He laughed. He thought it was a game."),
         ('d2', .25, "[warm, relieved] So I looked at the window again."),
         ('d3', .25, "[softly, smiling] And there he was. My brother. Safe."),
         ('d4', .5, "[confused, quiet] He was crying."),
         ('d5', .55, "[whispers, horrified] And in the window, {.35}he was alone.")]})
S['call'] = ('The Last Call', 2.2, {
 'rule': [('a1', .05, "[mysterious, low] In this town, the dead get one phone call."),
          ('a2', .25, "[quiet, heavy] My dad drove the snow plow. One night, he didn't come home."),
          ('a3', .2, "[hopeful, soft] So I sat by the phone, and I waited.")],
 'wait': [('b1', .3, "[hurt, quiet] Mom didn't talk to me. She didn't even look at me."),
          ('b2', .2, "[hurt] My little brother took my chair."),
          ('b3', .15, "[small, sad] And nobody put out my plate."),
          ('b4', .25, "[understanding, sad] I thought they were just sad.")],
 'ring': [('c1', .35, "[determined, soft] The phone never rang. So I picked it up myself."),
          ('c2', .5, "[puzzled, low] And in the kitchen, {.9}Mom's phone rang."),
          ('c3', .4, "[softly, like a child] I said, Mom? It's me."),
          ('c4', .4, "[voice trembling] She fell on her knees. {.3}She said, my baby.")],
 'snow': [('d1', .6, "[stunned, slowly realizing] Dad wasn't alone in the truck that night."),
          ('d2', .4, "[whispers, voice breaking] I was sitting next to him."),
          ('e1', .8, "[softly, in awe] Then somebody took my hand. He smelled like snow."),
          ('e2', .3, "[tenderly, warm, like a father] Dad said, I didn't call, kiddo."),
          ('e3', .4, "[whispers, tender, holding back tears] I was waiting for you.")]})
S['candle'] = ('The Candle', 2.0, {
 'rule': [('a1', .05, "[mysterious, low] In this town, everyone has a candle. When it burns out, so do you."),
          ('a2', .25, "[quiet, serious] Mine was tiny. The doctor said I wouldn't see the snow.")],
 'nights': [('b1', .25, "[hushed, scared] Every night, I was scared to sleep."),
            ('b2', .2, "[softly, surprised] But every morning, my candle was still there."),
            ('b3', .2, "[warm, happier with each one] The snow came. Then the flowers. Then my tenth birthday."),
            ('b4', .3, "[puzzled, tender] Mom always had bandages on her fingers."),
            ('b5', .15, "[light, amused] She said, I burned them cooking.")],
 'wax': [('c1', .4, "[hushed] One night, I stayed awake."),
         ('c2', .3, "[in awe, whispering] I saw her tip her candle over mine. {.3}Drop by drop."),
         ('c3', .3, "[voice trembling] Hers was almost gone."),
         ('c4', .3, "[holding back tears] I cried, stop. {.3}[tenderly, soothing] She said, shh. It's what moms do.")],
 'after': [('d1', .6, "[quiet, grieving] That winter, her light went out. {.4}Mine didn't."),
           ('e1', 1.0, "[calm, warm] I'm forty now. My daughter was born with a tiny candle."),
           ('e2', .25, "[smiling, soft] The doctors call it a miracle."),
           ('e3', .35, "[whispers, tender, moved to tears] And I always have bandages on my fingers.")]})
S['chair'] = ('The Empty Chair', 2.2, {
 'rule': [('a1', .05, "[hushed, ominous] In this town, you always leave one chair empty at dinner."),
          ('a2', .15, "[low] Nobody tells you who it's for."),
          ('a3', .25, "[warm, remembering] We were Mom, Dad, my brother, and me.")],
 'plate': [('b1', .25, "[quiet, uneasy] Every night, Dad put food on that plate."),
           ('b2', .2, "[whispering] Every morning, the plate was clean."),
           ('b3', .3, "[light, then worried] Then Grandma came to visit, and sat down in it.")],
 'count': [('c1', .4, "[tense, low voice] Dad turned white. He whispered, {.3}nobody count."),
           ('c2', .3, "[hushed, scared] So I counted. {.35}Five of us."),
           ('c3', .4, "[whispers, horrified] But six forks were moving.")],
 'girl': [('d1', .5, "[puzzled, like an old woman] Grandma pointed, and said: who's the little girl?"),
          ('d2', .25, "[laughing softly] I laughed. That's my sister."),
          ('d3', .2, "[sure, warm] She had always been there. Every dinner. Every birthday."),
          ('d4', .45, "[low, trembling, like a frightened father] Dad said, son. {.4}You don't have a sister."),
          ('e1', .6, "[whispers, terrified] Then she looked at me, and smiled."),
          ('e2', .5, "[low, chilling] Go back to the start. {.25}She was there the whole time.")]})

bare = lambda s: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]|\{[^}]*\}', ' ', s)).strip()
if __name__ == '__main__':
    tot = 0
    for ep, (title, tail, scenes) in S.items():
        d = f'{ROOT}/script/ep{ep}'; os.makedirs(d, exist_ok=True); lines = []
        for L in scenes.values():
            for i, hold, t in L:
                beat = {}; n = 0
                for w in re.sub(r'\[[^\]]*\]', ' ', t).split():
                    m = re.match(r'\{([\d.]+)\}(.*)', w)
                    if m: beat[str(n)] = float(m[1]); w = m[2]
                    if w: n += 1
                x = {'id': i, 'who': 'adam', 'hold': hold, 'text': bare(t)}
                if beat: x['beat'] = beat
                lines.append(x)
        json.dump({'title': title, 'about': 'written by script/town_shorts.py: change the words there', 'speed': 1.25, 'voice_dir': 'voice_kadam', 'tail': tail, 'lines': lines}, open(d + '/narration.json', 'w'), indent=1)
        A = {k: {i: re.sub(r'\{[^}]*\}', '', t) for i, _, t in L} for k, L in scenes.items()}; json.dump({**V, 'scenes': A}, open(d + '/adam.json', 'w'), indent=1)
        w = sum(len(l['text'].split()) for l in lines); c = sum(len('\n\n'.join(s.values())) for s in A.values()); g = sum(l['hold'] + sum(max(0, b - .15) for b in l.get('beat', {}).values()) for l in lines); tot += c
        print(f"{ep:7s} {title:18s} {len(lines)} lines {w} words, about {w / 3.55 + g + tail:.0f} s, {c} characters")
    print('characters for all six, one take:', tot)
