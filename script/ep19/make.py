#!/usr/bin/env python3
"""Ep19 EL DORADO: writes script/ep19/narration.json. (id, who, hold = the pause before the line for action or a laugh, text)"""
import json, os
N, C, H, R = 'narrator', 'crane', 'haldor', 'ruth'
L = [
 # cold open: the raft, the river, the waterfall
 ('o1', N, 0.5, "This river ends in a waterfall. The pirates on this raft don't know that yet. They're too busy looking for a city made of gold.", None),
 ('o2', H, 0.4, "Faster! I can smell the gold!", None),
 ('o3', R, 0.5, "Haldor. That sound isn't gold. That's a waterfall!", None),
 ('o4', N, 1.6, "For almost five hundred years, people have searched for El Dorado, the lost city of gold. Some of them never came home. By the end of this video, you'll see the real one. And it fits in your hand.", None),
 ('o5', N, 0.4, "This is Lost Legends. Every legend has a true story.", None),
 # act 1: the map
 ('a1', N, 0.9, "Three weeks earlier, in a very bad tavern, Captain Crane won a treasure map in a game of cards.", 'The map'),
 ('a2', C, 0.4, "El Dorado. The city of gold! Golden streets. Golden roofs. Golden spoons!", None),
 ('a3', H, 0.3, "Golden spoons? Captain, I am already packed.", None),
 ('a4', R, 0.4, "One question. If you had a map to a city of gold, why would you bet it on a card game?", None),
 ('a5', N, 0.5, "Good question, Ruth. Remember it. It's going to matter.", None),
 ('a6', N, 0.4, "The man who lost the map was Captain Rook. He only bet it because he always cheats. But that night, Haldor was cheating too.", None),
 ('a7', N, 0.6, "So now it was a race. Up a brown river as wide as a lake, and into a jungle so thick that noon looked like evening.", 'Into the jungle'),
 ('a8', N, 0.5, "And they weren't the first. In fifteen thirty-six, about eight hundred Spanish soldiers marched up this same river, looking for gold.", None),
 ('a9', N, 0.4, "Snakes. Jaguars. Fever. Then the food ran out. So they ate lizards. Then they ate frogs. Then they ate the leather off their own swords.", None),
 ('a10', N, 0.4, "Eight hundred men went in. Fewer than two hundred walked out.", None),
 ('a11', H, 0.5, "Nobody is eating my belt.", None),
 ('a12', N, 0.7, "That night, they slept beside the river. The fire burned low. And a hand came out of the dark.", None),
 ('a13', R, 1.2, "Captain! Wake up! The map is gone!", None),
 ('a14', N, 0.4, "Captain Rook had the map, and the faster boat. So the crew built a raft, jumped on, and never asked one very important question. Why is the river getting louder?", None),
 # act 2: over the edge, the cave, the ball, the mountains
 ('b1', N, 0.8, "And that's how you end up here.", 'Over the edge'),
 ('b2', C, 1.0, "Everybody, hold on to Haldor!", None),
 ('b3', N, 2.0, "It turns out that Haldor floats. Nobody knew that. Not even Haldor.", None),
 ('b4', N, 0.6, "But behind the waterfall, where no map had ever looked, there was a cave. And somebody had been here before.", None),
 ('b5', R, 0.6, "There's no city on this wall. It's just a man, standing on a raft.", None),
 ('b6', C, 0.3, "Then the city must be behind him. Keep walking!", None),
 ('b7', N, 0.5, "And then Haldor saw something shiny on the floor. And he picked it up. That was a mistake.", None),
 ('b8', H, 1.6, "I'm putting it back! I'm putting it back!", None),
 ('b9', N, 1.8, "They came out on the other side of the mountain. No more jungle. Cold, thin air, and the clouds were below their feet.", 'Above the clouds'),
 ('b10', N, 0.5, "This is where the Muisca people lived, high in the mountains of Colombia. They were some of the best goldsmiths in the Americas.", None),
 ('b11', N, 0.3, "But here's the strange part. There's almost no gold in these mountains. They had salt. So they traded their salt for gold, and then they gave the gold away. You'll see why.", None),
 ('b12', N, 0.6, "One last ridge. One last step. And there it was, right where the old stories said. A lake, almost perfectly round. No streets. No roofs. No city.", None),
 ('b13', H, 0.8, "Captain. Where are the spoons?", None),
 # act 3: the golden one
 ('c1', N, 0.9, "An old woman was sitting by the water. She looked at the wet pirates, and she laughed. She had met people like this before.", 'The golden one'),
 ('c2', N, 0.4, "El Dorado, she told them, was never a place. It's Spanish. It means the golden one. El Dorado was a man.", None),
 ('c3', N, 0.8, "When the Muisca chose a new king, they brought him here, to this lake. They covered his skin in sticky earth. And then they blew gold dust all over him, until he shone like the sun.", None),
 ('c4', N, 0.6, "He stepped onto a raft, with a pile of gold and emeralds at his feet. They rowed him out to the middle of the lake. Everybody went quiet.", None),
 ('c5', N, 1.0, "And he threw it in. All of it. It wasn't lost, and it wasn't hidden. It was a gift to the gods.", None),
 ('c6', C, 0.7, "He threw it away? All of it?", None),
 ('c7', H, 0.6, "So the gold is in the lake. The gold is in the lake!", None),
 ('c8', N, 1.6, "There was just one problem. Haldor floats.", None),
 ('c9', N, 1.2, "He wasn't the first to try. In fifteen forty-five, a Spanish captain forced people to empty this lake by hand, with buckets. For three months. The water dropped by three metres. And yes, they found gold.", 'The lake always wins'),
 ('c10', N, 0.4, "In fifteen eighty, a merchant cut a giant slice out of the mountain, to let the water out. You can still see that cut today.", None),
 ('c11', N, 0.4, "And a little over a hundred years ago, a company drained it all the way to the bottom. They found soft, deep mud. Then the sun came out, and the mud baked as hard as cement.", None),
 ('c12', N, 0.6, "The rain came back. The lake filled up again. The lake always wins.", None),
 ('c13', R, 0.8, "But if there was never a city, who drew the map?", None),
 # act 4: the true story
 ('d1', N, 0.8, "Here's the true story. The Spanish heard about a golden man. And every time somebody told the story, it grew. A golden man. A golden town. A golden city. A golden empire.", 'The true story'),
 ('d2', N, 0.4, "Then the mapmakers drew it. For two hundred years, maps of South America showed a giant lake, with a golden city beside it. That lake was never there. Nobody had checked.", None),
 ('d3', N, 0.4, "And that is the map that Captain Rook stole.", None),
 ('d4', R, 1.2, "Let him keep it.", None),
 ('d5', N, 0.5, "But real people followed those maps too. Sir Walter Raleigh sailed from England to find the golden city. Twice. He lost his son out there. He came home with nothing. And the king cut off his head.", None),
 ('d6', N, 0.6, "And then, in nineteen sixty-nine, somebody really found El Dorado. Not a king. Not an explorer. A farmer, in a small cave in Colombia.", 'The real El Dorado'),
 ('d7', N, 0.6, "It's a raft, made of gold. It's about as long as your hand. And there in the middle, bigger than everybody else, stands the golden king.", None),
 ('d8', N, 0.5, "This is El Dorado. The real one. You can go and see it today, in the Gold Museum in Bogota.", None),
 ('d9', N, 0.6, "And there's one more thing. A few years ago, scientists flew over the Amazon, and shot lasers down through the trees. Under the leaves, they found real lost cities. Straight roads. Gardens. Thousands of buildings. Two and a half thousand years old.", None),
 ('d10', N, 0.4, "There was no gold in them. So the treasure hunters never even noticed.", None),
 ('d11', N, 0.7, "Back at the lake, the old woman told the crew the only rule. You don't come here to take. You come here to give.", None),
 ('d12', H, 0.8, "My lucky coin. This hurts. This really hurts.", None),
 ('d13', C, 1.4, "We found El Dorado. And we're going home poorer.", None),
 ('d14', N, 0.6, "So now you tell me. You're standing at that lake. The gold is right there, and nobody's looking. Do you jump in? Tell me in the comments. And don't go far. The sea has more legends, and every legend has a true story.", None),
]
about = ("Ep19 EL DORADO. Lost Legends with the Kestrel crew in the new thin-ink cartoon look. Speakers (locked voices): narrator, crane (captain), haldor (bosun), ruth (mate); Finn is on screen "
 "but never speaks; Captain Rook (the rival) and the old Muisca woman never speak. Real facts: Gonzalo Jimenez de Quesada's march up the Magdalena, April 1536: 600 to 800 men (sources differ), about 180 "
 "survived; they ate snakes, lizards, frogs and the leather of their harness and sword scabbards; the Muisca, goldsmiths of the high plain near Bogota, traded salt for gold; El Dorado = 'the golden one', the new ruler covered in "
 "sticky earth and gold dust, rowed onto Lake Guatavita, offering gold and emeralds (Juan Rodriguez Freyle's account); 1545 Hernan Perez de Quesada, a bucket chain of forced labour, about three months, "
 "three metres; 1580 Antonio de Sepulveda's notch in the rim, still visible; about 1904-1912 a company drained it, the mud set hard in the sun; protected since 1965; Lake Parime and Manoa on maps from the 1590s to the early 1800s; "
 "Raleigh 1595 and 1617, his son Walter died there, executed 29 October 1618; the Muisca raft found in 1969 in a cave at Pasca, 19.5 cm long, Museo del Oro, Bogota; the Upano Valley "
 "(Ecuador), Rostain et al., Science, January 2024: lidar, more than 6,000 platforms, straight roads, about 2,500 years old. The cave, the stone ball, Rook and the woman are fiction.")
if __name__ == '__main__':
    out = {'title': 'We Found El Dorado, the City of Gold', 'about': about, 'tail': 5.0, 'lines': []}
    for i, w, h, t, c in L:
        d = {'id': i, 'who': w, 'hold': h, 'text': t}
        if c: d['chapter'] = c
        out['lines'].append(d)
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'narration.json')
    json.dump(out, open(p, 'w'), indent=1, ensure_ascii=False)
    n = sum(len(x[3].split()) for x in L); print(len(L), 'lines', n, 'words')
