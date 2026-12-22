// Haldor as a poster portrait for the Ep19 thumbnail: drawn by hand in 1920x1080 pixels with smooth curves, opaque
// layers only (nothing see-through crossing anything else), soft shading under one clean ink line.
const INK = '#2a1318';
// a smooth path through points; [x, y, 1] is a corner
export function path(P, closed = true) { const p = new Path2D(), n = P.length, at = (i) => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]; p.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6; const c1 = b[2] ? [b[0], b[1]] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k], c2 = c[2] ? [c[0], c[1]] : [c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k]; p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]); } if (closed) p.closePath(); return p; }
export const oval = (x, y, a, b, r = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, r, 0, 7); return p; };
export const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([a, c]) => q.addColorStop(a, c)); return q; };
export const rad = (g, x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([a, c]) => q.addColorStop(a, c)); return q; };
export function shape(g, p, fill, { lw = 9, ink = INK, inside } = {}) { g.save(); g.lineJoin = g.lineCap = 'round'; g.fillStyle = fill; g.fill(p); if (inside) { g.save(); g.clip(p); inside(g); g.restore(); } if (lw) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(p); } g.restore(); }
export const soft = (g, b, fn) => { g.save(); g.filter = b ? `blur(${b}px)` : 'none'; fn(g); g.restore(); };
// a brush line, thick in the middle, thin at the ends
export function brush(g, P, w, { col = INK, ta = 0.1, tb = 0.1 } = {}) { const S = [], n = P.length, at = (i) => P[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 14; j++) { const t = j / 14, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); S.push([f(0), f(1)]); } S.push(P[n - 1]);
  const L = [], R = []; S.forEach((s, i) => { const u = i / (S.length - 1), a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = u < 0.5 ? ta + (1 - ta) * Math.sin(u * Math.PI) : tb + (1 - tb) * Math.sin(u * Math.PI), h = w / 2 * e; L.push([s[0] - (b[1] - a[1]) / l * h, s[1] + (b[0] - a[0]) / l * h]); R.push([s[0] + (b[1] - a[1]) / l * h, s[1] - (b[0] - a[0]) / l * h]); });
  g.fillStyle = col; g.beginPath(); [...L, ...R.reverse()].forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); }
const SK = { hi: '#ffd9ae', base: '#f4b488', sh: '#d0815c', deep: '#96503f' };
export const seed = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };

export function haldor(g, { ix = 1440, iy = 640, spark = '#ffd84a' } = {}) { // ix, iy: where he looks; spark: what shines in his eye
  // ---- shirt
  shape(g, path([[1030, 1240, 1], [1070, 1090], [1210, 1000], [1420, 1040], [1620, 985], [1800, 955], [1960, 1030], [2040, 1240, 1]]), '#fdf3e0', { lw: 10, inside: () => { g.strokeStyle = '#2f6fc4'; g.lineWidth = 40; for (let i = 0; i < 4; i++) { const y = 1030 + i * 82; g.stroke(path([[960, y + 90], [1200, y + 30], [1450, y + 70], [1700, y + 5], [2060, y + 60]], false)); } soft(g, 26, () => { g.fillStyle = 'rgba(40,20,80,0.5)'; g.fill(path([[1080, 960], [1330, 1130], [1640, 1090], [1780, 930], [1400, 900]])); }); g.fillStyle = rad(g, 900, 1050, 420, [0, 'rgba(255,200,70,0.6)'], [1, 'rgba(255,200,70,0)']); g.fillRect(900, 900, 1100, 400); } });
  // ---- the ear and its ring, behind the face
  shape(g, path([[1688, 560], [1748, 528], [1806, 566], [1812, 650], [1772, 730], [1706, 742]]), lin(g, 1690, 540, 1810, 720, [0, SK.base], [1, SK.sh]), { inside: () => soft(g, 6, () => { g.fillStyle = 'rgba(150,80,63,0.65)'; g.fill(path([[1720, 610], [1760, 580], [1784, 620], [1768, 684], [1726, 700]])); }) }); brush(g, [[1722, 600], [1764, 584], [1782, 632], [1752, 676]], 8);
  g.lineWidth = 27; g.strokeStyle = INK; g.stroke(oval(1764, 798, 40, 46)); g.lineWidth = 15; g.strokeStyle = lin(g, 1724, 750, 1804, 846, [0, '#fff2a0'], [0.45, '#ffc62e'], [1, '#c9780f']); g.stroke(oval(1764, 798, 40, 46));
  // ---- face
  const F = path([[1118, 440], [1092, 560], [1080, 700], [1082, 850], [1130, 980], [1230, 1058], [1370, 1084], [1520, 1058], [1640, 976], [1712, 850], [1734, 700], [1728, 540], [1690, 400], [1420, 290], [1200, 330]]);
  shape(g, F, lin(g, 1120, 420, 1740, 980, [0, SK.hi], [0.4, SK.base], [1, '#e39a72']), { lw: 11, inside: () => {
    soft(g, 5, () => { g.fillStyle = 'rgba(196,112,80,0.75)'; g.fill(path([[1760, 380], [1676, 520], [1690, 700], [1640, 880], [1530, 990], [1370, 1040], [1220, 1030], [1140, 1010], [1230, 1130], [1500, 1130], [1800, 960]])); });
    soft(g, 34, () => { g.fillStyle = 'rgba(92,58,72,0.42)'; g.fill(path([[1090, 850], [1150, 800], [1290, 770], [1440, 810], [1590, 800], [1720, 760], [1700, 980], [1400, 1130], [1130, 1030]])); }); // beard shadow: soft on every side
    soft(g, 16, () => { g.strokeStyle = 'rgba(140,66,46,0.75)'; g.lineWidth = 62; g.stroke(path([[1080, 488], [1230, 432], [1400, 410], [1570, 426], [1760, 500]], false)); });
    g.fillStyle = rad(g, 1590, 790, 120, [0, 'rgba(238,80,60,0.6)'], [1, 'rgba(238,80,60,0)']); g.fillRect(1440, 640, 300, 300);
    g.fillStyle = rad(g, 960, 880, 420, [0, 'rgba(255,214,92,0.95)'], [0.5, 'rgba(255,200,80,0.42)'], [1, 'rgba(255,190,70,0)']); g.fillRect(1000, 380, 500, 760);
    soft(g, 7, () => { g.strokeStyle = 'rgba(150,205,255,0.8)'; g.lineWidth = 16; g.stroke(path([[1722, 520], [1730, 700], [1706, 860], [1632, 984], [1520, 1066]], false)); });
    for (let i = 0; i < 90; i++) { const a = seed(i) * Math.PI, r = 0.82 + 0.32 * seed(i + 200), x = 1392 + Math.cos(a) * 285 * r, y = 846 + Math.sin(a) * 196 * r; if (y < 872 && x > 1180 && x < 1500) continue; g.strokeStyle = 'rgba(66,36,40,0.75)'; g.lineWidth = 4.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 * (seed(i + 50) - 0.5), y + 11); g.stroke(); } } });
  // ---- the mouth: jaw on the floor
  const M = path([[1190, 838], [1240, 812], [1310, 820], [1392, 806], [1444, 838], [1452, 912], [1412, 990], [1330, 1026], [1246, 1008], [1194, 942], [1180, 884]]);
  soft(g, 8, () => { g.strokeStyle = 'rgba(150,60,50,0.55)'; g.lineWidth = 34; g.stroke(M); });
  shape(g, M, lin(g, 1300, 810, 1310, 1020, [0, '#2a0a14'], [0.6, '#5c1422'], [1, '#7c1f2c']), { lw: 12, inside: () => {
    shape(g, path([[1206, 1040], [1230, 960], [1300, 926], [1350, 940], [1410, 930], [1440, 980], [1420, 1060]]), lin(g, 1300, 930, 1300, 1030, [0, '#ff8d86'], [1, '#d94a55']), { lw: 7 }); brush(g, [[1328, 950], [1332, 980], [1326, 1012]], 7, { col: '#b03444' });
    const te = [[1184, 1240], [1240, 1300], [1300, 1356], [1356, 1408], [1408, 1462]]; te.forEach(([a, b], i) => shape(g, path([[a, 790, 1], [a + 1, 850 + (i % 2) * 5], [a + 12, 868 + (i % 2) * 6], [b - 12, 868 + (i % 2) * 6], [b - 1, 850 + (i % 2) * 5], [b, 790, 1]]), i === 3 ? lin(g, a, 800, b, 870, [0, '#fff3a0'], [0.5, '#ffc935'], [1, '#d98b14']) : lin(g, a, 800, a, 870, [0, '#d8cfc4'], [0.5, '#fffdf4'], [1, '#ffffff']), { lw: 6 })); } });
  brush(g, [[1218, 1048], [1310, 1062], [1404, 1046]], 9, { col: '#8e4a3a' });
  brush(g, [[1448, 756], [1500, 800], [1520, 868], [1504, 930]], 11, { col: '#8a4436' });
  // ---- the good eye: wide open, looking down at the gold
  soft(g, 12, () => { g.fillStyle = 'rgba(168,84,60,0.6)'; g.fill(oval(1476, 604, 128, 152)); });
  const E = path([[1366, 610], [1376, 500], [1432, 442], [1500, 440], [1562, 496], [1580, 604], [1556, 698], [1484, 744], [1412, 722]]);
  shape(g, E, lin(g, 1470, 440, 1470, 740, [0, '#dfe6f4'], [0.35, '#ffffff'], [1, '#fff4dc']), { lw: 11, inside: () => {
    shape(g, oval(ix, iy, 64, 68), rad(g, ix - 6, iy + 22, 74, [0, '#d98f3a'], [0.55, '#8a4f22'], [1, '#4a2612']), { lw: 8 }); g.strokeStyle = 'rgba(255,200,110,0.55)'; g.lineWidth = 3; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; g.beginPath(); g.moveTo(ix + Math.cos(a) * 36, iy + Math.sin(a) * 38); g.lineTo(ix + Math.cos(a) * 55, iy + Math.sin(a) * 58); g.stroke(); }
    g.fillStyle = '#120608'; g.fill(oval(ix, iy, 30, 32)); g.fillStyle = spark; g.fill(oval(ix - 24, iy + 32, 15, 11, -0.4)); g.fillStyle = '#ffffff'; g.fill(oval(ix + 22, iy - 28, 19, 21)); g.fill(oval(ix - 30, iy - 10, 7, 8));
    soft(g, 9, () => { g.strokeStyle = 'rgba(70,60,110,0.6)'; g.lineWidth = 40; g.stroke(path([[1356, 580], [1374, 492], [1432, 432], [1504, 430], [1568, 488], [1590, 590]], false)); });
    g.strokeStyle = 'rgba(226,84,70,0.55)'; g.lineWidth = 3.5; for (const l of [[[1574, 620], [1548, 612], [1532, 622]], [[1566, 668], [1544, 656], [1536, 640]], [[1572, 560], [1552, 566], [1544, 556]]]) g.stroke(path(l, false)); } });
  brush(g, [[1398, 770], [1470, 792], [1550, 764], [1590, 712]], 9, { col: '#96503f' }); brush(g, [[1580, 520], [1606, 500], [1622, 470]], 8, { col: '#96503f' });
  // ---- the patch, one solid piece with a stitched edge
  const PT = path([[1098, 520], [1150, 500], [1236, 504], [1278, 530], [1282, 610], [1248, 684], [1188, 712], [1124, 690], [1092, 610]]);
  g.save(); g.clip(F); soft(g, 10, () => { g.fillStyle = 'rgba(120,56,40,0.6)'; g.fill(path([[1096, 530], [1290, 536], [1296, 640], [1200, 736], [1110, 710]])); }); g.restore(); // shadows stay on the face
  brush(g, [[1262, 520], [1306, 470], [1340, 410]], 21, { col: INK, ta: 1, tb: 1 }); brush(g, [[1112, 520], [1104, 486], [1108, 452]], 20, { col: INK, ta: 1, tb: 1 });
  shape(g, PT, lin(g, 1110, 500, 1270, 710, [0, '#4a3c50'], [0.45, '#251b2b'], [1, '#15101a']), { lw: 10, ink: '#120a10', inside: () => { soft(g, 9, () => { g.strokeStyle = 'rgba(255,205,90,0.75)'; g.lineWidth = 12; g.stroke(path([[1096, 560], [1096, 620], [1130, 692], [1190, 712]], false)); g.strokeStyle = 'rgba(190,180,230,0.45)'; g.lineWidth = 14; g.stroke(path([[1130, 532], [1190, 522], [1244, 532]], false)); }); } });
  g.save(); g.setLineDash([13, 11]); g.strokeStyle = '#8d7b94'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(path([[1114, 536], [1156, 518], [1232, 522], [1262, 542], [1264, 608], [1234, 668], [1186, 692], [1134, 674], [1108, 606]])); g.restore();
  // ---- the nose: big, round, opaque, in front of everything on the face
  const N = path([[1262, 640], [1206, 682], [1180, 748], [1206, 808], [1268, 824], [1322, 816], [1374, 796], [1388, 744], [1362, 688], [1330, 640]]);
  soft(g, 10, () => { g.fillStyle = 'rgba(150,66,48,0.65)'; g.fill(path([[1220, 760], [1210, 830], [1300, 850], [1392, 820], [1408, 750]])); });
  shape(g, N, rad(g, 1258, 716, 180, [0, '#ffc09a'], [0.45, '#f6916c'], [1, '#d0604a']), { lw: 10, inside: () => { soft(g, 8, () => { g.fillStyle = 'rgba(176,66,54,0.6)'; g.fill(path([[1230, 830], [1300, 786], [1380, 740], [1410, 800], [1330, 850]])); g.fillStyle = 'rgba(255,214,92,0.75)'; g.fill(path([[1176, 740], [1204, 712], [1212, 770], [1236, 812], [1196, 806]])); }); g.fillStyle = 'rgba(60,18,22,0.9)'; g.fill(oval(1240, 806, 18, 9, 0.15)); g.fill(oval(1322, 802, 20, 9, -0.2)); } });
  g.save(); g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; g.fill(oval(1258, 700, 24, 15, -0.5)); g.fill(oval(1294, 684, 8, 6, -0.4)); g.restore();
  // ---- bandana: the light is part of the cloth, the dots sit on top of it
  for (const [q, a] of [[[[1752, 470], [1830, 470], [1906, 520], [1960, 610], [1900, 632], [1866, 560], [1800, 520]], 0], [[[1748, 478], [1802, 520], [1838, 604], [1836, 700], [1782, 684], [1776, 600], [1736, 520]], 1]]) shape(g, path(q), lin(g, 1750, 470, 1890, 640, [0, a ? '#d62b26' : '#b81f22'], [1, '#8a1420']), { lw: 10 });
  const B = path([[1096, 494, 1], [1090, 372], [1140, 236], [1258, 134], [1420, 96], [1586, 130], [1702, 232], [1758, 372], [1766, 494, 1], [1640, 436], [1500, 412], [1380, 408], [1230, 432]]);
  shape(g, B, lin(g, 1130, 140, 1740, 470, [0, '#ff5a44'], [0.45, '#e3312b'], [1, '#a81a22']), { lw: 11, inside: () => {
    soft(g, 18, () => { g.fillStyle = 'rgba(110,8,30,0.55)'; g.fill(path([[1790, 200], [1690, 260], [1712, 400], [1770, 520], [1840, 460]])); g.fillStyle = 'rgba(255,190,130,0.55)'; g.fill(path([[1170, 270], [1270, 170], [1410, 136], [1420, 168], [1290, 212], [1200, 310]])); });
    for (const [x, y, a, b, r] of [[1182, 352, 27, 38, 0.35], [1290, 250, 37, 38, 0.2], [1330, 372, 41, 33, 0], [1440, 178, 42, 30, 0], [1468, 316, 43, 40, 0], [1590, 224, 36, 35, -0.35], [1612, 374, 38, 38, -0.2], [1700, 318, 24, 37, -0.3]]) { g.fillStyle = lin(g, x - a, y - b, x + a, y + b, [0, '#ffffff'], [1, x > 1550 ? '#e6c9c4' : '#fbeadb']); g.fill(oval(x, y, a, b, r)); } } });
  shape(g, path([[1092, 496, 1], [1090, 436], [1230, 372], [1384, 346], [1510, 350], [1650, 376], [1764, 436], [1768, 500, 1], [1640, 442], [1500, 416], [1380, 412], [1230, 436]]), lin(g, 1100, 400, 1760, 480, [0, '#ff4a38'], [0.5, '#cf2526'], [1, '#8e1520']), { lw: 10 }); brush(g, [[1130, 452], [1240, 406], [1384, 380], [1520, 384], [1640, 408]], 7, { col: 'rgba(90,8,20,0.7)' });
  shape(g, path([[1728, 440], [1764, 416], [1802, 436], [1806, 490], [1770, 516], [1732, 496]]), rad(g, 1752, 446, 74, [0, '#ff6a54'], [0.6, '#d62b26'], [1, '#9c1822']), { lw: 10 }); brush(g, [[1754, 446], [1772, 470], [1764, 496]], 7, { col: 'rgba(90,8,20,0.8)' });
  // ---- brows: high over the cloth, the way cartoons do it
  shape(g, path([[1382, 404], [1410, 336], [1480, 302], [1560, 322], [1606, 386], [1586, 398], [1540, 360], [1474, 350], [1424, 372], [1400, 412]]), '#3a2018', { lw: 7 }); shape(g, path([[1112, 446], [1136, 396], [1196, 380], [1254, 412], [1244, 434], [1194, 420], [1152, 430], [1126, 458]]), '#3a2018', { lw: 7 });
  // ---- a drop of sweat
  shape(g, path([[1656, 556, 1], [1684, 616], [1678, 652], [1652, 664], [1628, 648], [1630, 612]]), lin(g, 1640, 560, 1670, 660, [0, '#e8fbff'], [1, '#6cc4f0']), { lw: 7 }); g.fillStyle = '#ffffff'; g.fill(oval(1644, 634, 7, 12, 0.3));
}

const finger = (g, P, w, nail) => { // a round finger through P, widths w
  const L = [], R = [], n = P.length; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l, y = (b[0] - a[0]) / l; L.push([p[0] + x * w[i], p[1] + y * w[i]]); R.push([p[0] - x * w[i], p[1] - y * w[i]]); }); const e = P[n - 1], d = P[n - 2], l = Math.hypot(e[0] - d[0], e[1] - d[1]), tip = [e[0] + (e[0] - d[0]) / l * w[n - 1] * 1.05, e[1] + (e[1] - d[1]) / l * w[n - 1] * 1.05];
  const p = path([...L, tip, ...R.reverse()]); shape(g, p, lin(g, e[0], e[1] - w[1] * 1.2, e[0], e[1] + w[1] * 1.2, [0, '#ffe0a8'], [0.4, SK.base], [1, SK.sh]), { lw: 9, inside: () => soft(g, 7, () => { g.strokeStyle = 'rgba(150,76,58,0.6)'; g.lineWidth = w[1] * 0.75; g.stroke(path(L.map((q, i) => [q[0], q[1]]), false)); }) }); if (nail) nail(); };
// his open hand, palm up; the gold thing stands on it between the two calls
export function handBack(g) {
  shape(g, path([[1230, 1240, 1], [1150, 1130], [1010, 1040], [930, 1080], [900, 1240, 1]]), '#fdf3e0', { lw: 10 });
  finger(g, [[760, 940], [560, 934], [400, 916], [262, 880]], [46, 42, 38, 33]);
  finger(g, [[780, 966], [560, 968], [380, 956], [226, 922]], [48, 45, 41, 35]);
  finger(g, [[800, 996], [590, 1006], [410, 1000], [262, 972]], [48, 45, 41, 35]);
  finger(g, [[830, 1030], [650, 1044], [500, 1046], [372, 1030]], [44, 40, 36, 31]);
  shape(g, path([[640, 930], [780, 902], [930, 908], [1040, 950], [1110, 1040], [1140, 1240, 1], [900, 1240, 1], [800, 1130], [690, 1090], [628, 1010]]), 'rgba(0,0,0,0)', { lw: 0, inside: () => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1240; const q = c.getContext('2d'); q.fillStyle = lin(q, 800, 900, 860, 1160, [0, '#ffdda2'], [0.35, SK.base], [1, SK.sh]); q.fillRect(0, 0, 1920, 1240); q.globalCompositeOperation = 'destination-in'; q.fillStyle = lin(q, 640, 0, 790, 0, [0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']); q.fillRect(0, 0, 1920, 1240); g.drawImage(c, 0, 0); // the palm melts into the fingers
    soft(g, 16, () => { g.fillStyle = 'rgba(150,76,58,0.6)'; g.fill(path([[700, 1100], [830, 1080], [960, 1130], [1160, 1080], [1160, 1260], [800, 1260]])); g.fillStyle = 'rgba(120,56,40,0.55)'; g.fill(oval(720, 926, 210, 20)); }); } });
  brush(g, [[700, 1092], [800, 1130], [880, 1210], [900, 1260]], 11, { ta: 0.5, tb: 1 }); brush(g, [[800, 900], [930, 904], [1040, 946], [1112, 1040], [1140, 1180]], 11, { ta: 0.3, tb: 1 }); brush(g, [[770, 1050], [850, 1010], [890, 960]], 7, { col: '#96503f' });
}
export function handFront(g) { // the thumb, in front of the gold
  finger(g, [[1016, 1060], [970, 980], [930, 890], [916, 800]], [62, 54, 44, 38], () => { shape(g, path([[902, 776], [926, 768], [944, 786], [946, 824], [926, 838], [904, 824]]), lin(g, 900, 770, 946, 836, [0, '#fff0dc'], [1, '#f0b8a0']), { lw: 5, ink: '#96503f' }); brush(g, [[914, 880], [938, 874], [960, 880]], 6, { col: '#96503f' }); });
}
