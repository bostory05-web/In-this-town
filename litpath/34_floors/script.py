#!/usr/bin/env python3
"""The words of "100 Floors. Only One Gets Out." -> narration.json (hold = the pause BEFORE a line: something happens there)."""
import json, os
L = '''
a1 0.5 The floor is falling, and he is still asleep.
a2 3.2 This tower has one hundred floors.
a3 0.3 It has only one door, and that door is at the very top.
a4 0.6 Five strangers woke up at the bottom today.
a5 0.5 This is Talent. He has never had to try.
a6 0.4 This is Anger. He breaks what he can't open.
a7 0.4 This is Motivation. Nobody starts faster than he does.
a8 0.4 This is Discipline. He counts every step he takes.
a9 0.7 And this one has no name at all.
a10 0.3 The others looked at him once, and never again.
a11 0.7 On the wall, somebody had written the only rule.
a12 1.6 Only one gets out.
a13 0.9 Then the tower took the first floor back.
a14 4.4 There is no way down anymore. There is only up.
a15 0.6 By the end, you will know who he is.
a16 0.3 And you will wish that you had looked more closely.
b1 1.6 Floor ten belongs to Fear.
b2 0.4 One narrow beam, over ten floors of nothing.
b3 0.6 And down there in the dark, something is looking back.
b4 1.2 Talent crosses it in three jumps.
b5 1.0 Anger crosses it shouting.
b6 0.9 Motivation runs, and he does not look down.
b7 0.9 Discipline takes forty steps, and he counts all of them.
b8 1.0 The one without a name can't even stand up.
b9 0.4 So he goes on his hands and knees.
b10 1.3 And halfway across, he looks down.
b11 2.6 Fear does not push you. Fear waits until you stop moving.
b12 1.6 He is shaking the whole way, but he is moving.
b13 2.4 He is last again. But he is across.
c1 1.8 On floor twenty five, nothing attacks them.
c2 0.4 There is a fire, there are five warm beds, and the door is wide open.
c3 0.5 That makes it the most dangerous room in the tower.
c4 0.8 Five minutes, they tell each other. Only five minutes.
c5 1.0 And nobody sees that the door is getting smaller.
c6 0.9 Motivation falls asleep first, and his fire goes down with him.
c7 0.4 He was the fastest of them all, as long as it was new.
c8 1.0 Discipline gets up, because it is time to get up.
c9 0.3 He does not feel like it. He never said that he did.
c10 0.9 The one without a name can't open his eyes.
c11 0.8 Then something burns his hand.
c12 0.7 It is one small spark, the last one that Motivation had.
c13 0.7 He takes it with him, and he runs for the door.
c14 4.2 Now there are only four of them.
d1 1.6 Floor forty is full of people, and they are all clapping.
d2 0.4 But they are not clapping for everyone. They are clapping for Talent.
d3 0.6 Every screen shows him winning, again and again.
d4 0.6 The stairs are right behind him. He only has to turn around.
d5 0.6 One more minute, he says. They love me here.
d6 0.9 The one without a name pulls at his arm.
d7 0.9 But nobody can pull Talent away from himself.
d8 1.2 Nobody beat him. He simply stopped climbing.
d9 2.6 Then the screens turn to the one without a name, and the clapping stops.
d10 0.8 Not one person in that room believes that he will make it.
d11 1.0 He looks at them, and then he takes the stairs.
m1 1.8 Floor forty four is water.
m2 2.2 Floor forty nine is fire.
m3 2.2 Floor fifty three is cold, and it stays cold for a long time.
m4 1.0 He is still last. But he is not as far behind as he was.
e1 1.6 On floor sixty, somebody is already waiting for them.
e2 0.5 He has your size, your hands, and your shape.
e3 0.4 And whatever you do, he does it at the same moment.
e4 0.8 Anger hits first. Anger always hits first.
e5 1.0 And the punch comes right back.
e6 0.8 So he hits harder, and it comes back harder.
e7 1.6 He is the strongest of them all, and he is losing to himself.
e8 0.9 The one without a name is on the ground as well.
e9 0.6 He lifts his fists, and the other one lifts his.
e10 0.8 Then he has an idea that Anger never had.
e11 0.5 He puts his hands down.
e12 1.8 There is nobody left to fight, and the wall begins to open.
e13 0.8 Anger can't hear them. He is still hitting.
e14 1.0 And with his last punch, he breaks the way open for the other two.
e15 2.8 Now there are two of them, and thirty floors of stairs.
f1 1.0 No monster lives here, and nobody is watching.
f2 0.5 It is the same step, ten thousand times.
f3 0.8 This is where most people sit down.
f4 1.2 On floor seventy, his legs stop.
f5 0.7 Go on without me, he says.
f6 0.9 Discipline does not give a speech. He only says, next step.
f7 1.4 So they stop counting floors, and they count one step.
f8 1.4 Floor seventy five. Floor eighty. Floor eighty five.
f9 1.6 And on floor ninety, the stairs end.
f10 1.2 There is a hole in the tower, and there is no next step.
f11 0.6 For the first time, Discipline does not know what to do.
f12 0.8 The floor is breaking, and the gap is too wide for him.
f13 0.8 So Discipline kneels down, and he puts his hands together.
f14 0.6 If there is no next step, he says, then I will be the step.
f15 1.2 And the one without a name jumps, the way that Talent jumps.
f16 3.6 When he looks back, there is nobody there.
f17 0.9 There is only a headband in his hand.
g1 2.2 Floor ninety nine is completely dark.
g2 0.6 And in the dark there is a voice, and he knows it very well.
g3 0.9 Talent was faster than you, it says. Anger was stronger than you.
g4 0.6 Discipline is gone, because he had to carry you.
g5 0.7 You were last on every single floor. So why should it be you?
g6 1.6 He has no answer. He only has what they left him.
g7 0.9 He opens his hand, and the spark is still there.
g8 0.9 He ties the headband, and he takes one step.
g9 1.0 The way is blocked, so he hits it the way that Anger did.
g10 1.8 The floor breaks, so he jumps the way that Talent did.
g11 3.6 And for the first time, there is nobody in front of him.
h1 3.4 Floor one hundred. One door. And only one gets out.
h2 0.9 Now go back to the first minute, and look at the floor.
h3 0.8 Five of them woke up there. Only one of them has a shadow.
h4 2.2 They were never five people.
h5 0.7 They were one person, and everything that he had inside him.
h6 0.9 Take every colour of light and put them together, and you get white.
h7 1.6 That is why he has no name. It was yours the whole time.
h8 1.2 Only one gets out. But nobody was left behind.
h9 3.6 Outside there is another tower, and it is even higher.
h10 0.6 But this time, he knows who is coming with him.
h11 1.2 So tell me, which floor are you on?
'''
rows = [l.split(' ', 2) for l in L.strip().splitlines()]; H = os.path.dirname(os.path.abspath(__file__))
pins = json.load(open(H + '/pins.json')) if os.path.exists(H + '/pins.json') else {}
json.dump({'lines': [{'id': a, 'who': 'path', 'hold': float(b), 'text': c, **({'pin': pins[a]} if a in pins else {})} for a, b, c in rows], 'tail': 5.0}, open(H + '/narration.json', 'w'), indent=1)
w = sum(len(c.split()) for *_, c in rows); h = sum(float(b) for _, b, _ in rows); print(len(rows), 'lines', w, 'words; holds %.0f s; at 2.7 words/s %.0f s' % (h, h + w / 2.7 + 5 + .25 * len(rows)))
