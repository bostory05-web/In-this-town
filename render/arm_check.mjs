// Every arm, hand, leg and head of a Short, in every frame, by numbers (no picture is drawn, a 90 s film takes about a minute):
//   EP=lie node render/arm_check.mjs [from] [to]   -> build/ep<EP>/arms.txt (and the worst ones on the screen)
// jump = the arm, elbow or hand leaps from one frame to the next · spin = the hand turns round its own arm · flip = the elbow swings round while the hand hardly moves
// body / head / leg = an arm or hand inside the body, the head or a leg · other = a hand inside somebody else · short = the hand does not get to the thing it should touch · up = an elbow above the shoulder with the hand below it
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FILM = path.join(ROOT, 'film'), EP = process.env.EP || 'shadow', [from = 0, to = 1e9] = process.argv.slice(2).map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(FILM, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(FILM) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 108, height: 192 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.addInitScript(() => { window.DRY = 1; });
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?render=1&w=108&h=192&ep=${EP}&qa=1&nocap=1`); await page.waitForFunction(() => window.FILM && (window.FILM.ready || window.FILM.error), null, { timeout: 240000 });
const er = await page.evaluate(() => window.FILM.error); if (er) { console.log(er); process.exit(1); }
const S = (await page.evaluate(() => window.FILM.SHOTS.map((s) => ({ t0: s.t0, t1: s.t1, name: s.name })))).filter((s) => s.t1 > from && s.t0 < to), OUT = [];
if (process.env.TRACE) await page.evaluate((x) => { window.TRACE = x; }, process.env.TRACE); // TRACE=bro: the arm of one figure in every frame
for (const s of S) {
  const r = await page.evaluate(({ s, fps }) => {
    const F = window.FILM, cam = window.__CAM, out = {}, prev = new Map(), D = 180 / Math.PI, near = (o) => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    const add = (key, t, v, note) => { const a = out[key] ||= { n: 0, max: 0, at: t, t0: t, t1: t }; a.n++; a.t1 = t; if (v > a.max) { a.max = v; a.at = t; a.note = note; } };
    const names = window.CASTNAMES || new Map();
    for (let f = Math.round(s.t0 * fps); f < Math.round(s.t1 * fps); f++) {
      const t = f / fps + 1e-4; window.ARMQA = new Set(); F.renderAt(t); cam.updateMatrixWorld();
      for (const P of window.ARMQA) {
        if (!near(P.root) || P.flatOnly) { prev.delete(P); continue; } const h = P.head.getWorldPosition(P.head.position.clone()), hp = h.clone().project(cam);
        if (window.TRACE && P.id.startsWith(window.TRACE)) (window.TR ||= []).push(t.toFixed(2) + ' ' + [-1, 1].map((k) => ['sh', 'tg', 'el', 'end'].map((n) => n + ' ' + P.qa[k][n].toArray().map((x) => x.toFixed(2)).join(',')).join('  ')).join('  |  '));
        const seen = (p, m = 1.12) => { const q = P.root.localToWorld(p.clone()).project(cam); return Math.abs(q.x) < m && Math.abs(q.y) < m && q.z < 1; }, who = P.id.replace(/#.*$/, ''), L = P.L, A = P.lens.ua + P.lens.fa, was = prev.get(P), now = { a: {}, l: {}, head: P.root.worldToLocal(h.clone()), root: P.root.position.clone() };
        // how big the figure is in the picture: a glitch far away is not seen
        const big = (() => { const a = h.clone(), d = a.distanceTo(cam.position); return L.R / d / Math.tan(cam.fov / 2 / D); })(); if (big < 0.03) { continue; }
        for (const k of [-1, 1]) {
          const q = P.qa?.[k]; if (!q) continue; const H = P.arms[k].hand, hq = H.quaternion.clone(), vis = seen(q.end) || seen(q.el), side = k > 0 ? 'L' : 'R', key = (x) => `${who}|${side} ${x}`; // (k = 1 is the figure's left hand)
          const ax = q.end.clone().sub(q.sh).normalize(), ed = q.el.clone().sub(q.sh); ed.addScaledVector(ax, -ed.dot(ax)); const bend = ed.length(); if (bend > 1e-6) ed.divideScalar(bend);
          const c = now.a[k] = { el: q.el, end: q.end, sh: q.sh, hq, ed, bend, v: null }; if (!vis) { c.off = 1; }
          const w = was?.a[k]; if (w && vis && !w.off) {
            c.v = { el: q.el.clone().sub(w.el), end: q.end.clone().sub(w.end), sh: q.sh.clone().sub(w.sh) }; c.rot = 2 * Math.acos(Math.min(1, Math.abs(hq.dot(w.hq)))) * D;
            const mv = c.v.end.clone().sub(c.v.sh).length(), sp = Math.max(c.v.el.length(), c.v.end.length()) / A;
            if (sp > 0.62) add(key('jump'), t, sp, 'leap');
            if (w.v) { const j = Math.max(c.v.el.clone().sub(w.v.el).length(), c.v.end.clone().sub(w.v.end).length()) / A; if (j > 0.13) add(key('jump'), t, j); if (Math.abs(c.rot - w.rot) > 16 || c.rot > 32) add(key('spin'), t, c.rot); }
            const fl = Math.acos(Math.max(-1, Math.min(1, ed.dot(w.ed)))) * D * Math.min(1, bend / 0.03); if (fl > 11 && fl > 260 * mv / A * 0.5) add(key('flip'), t, fl);
          }
          if (vis) {
            // inside the body or the head (deeper than a sleeve pressed against it)
            const T = P.torso, hc = P.head, pts = [[0.45, q.el, q.end], [0.7, q.el, q.end], [1, q.el, q.end]].map(([m, a, z]) => a.clone().lerp(z, m)); let bd = 0, hd = 0;
            pts.forEach((p, i) => { const W = P.root.localToWorld(p.clone()), u = T.worldToLocal(W.clone()), v = hc.worldToLocal(W.clone()); if (u.y > 0.02 && u.y < L.tor * 0.9) { const rr = L.sh * (L.belly || 1) * (u.y < L.tor * 0.62 ? 0.98 : 0.84), e = Math.hypot(u.x, u.z / 0.78); bd = Math.max(bd, (rr - e) - (i === 2 ? 0 : 0)); } hd = Math.max(hd, L.R * 0.97 - v.length()); });
            if (bd > 0.035) add(key('body'), t, bd * 100); if (hd > 0.03) add(key('head'), t, hd * 100);
            // a hand inside a leg: his own ('leg') or somebody else's leg or body ('other')
            const HW = H.getWorldPosition(H.position.clone()); let ld = 0, od = 0; const seg = (p, a, b) => { const d = b.clone().sub(a), m = Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq()))); return p.distanceTo(a.clone().addScaledVector(d, m)); };
            for (const O of window.ARMQA) { if (!near(O.root) || O.flatOnly) continue; for (const j of [-1, 1]) { const G = O.legs[j]; if (!G) continue; const w0 = G.th.getWorldPosition(G.th.position.clone()), w1 = G.sh.getWorldPosition(G.sh.position.clone()), w2 = G.foot.getWorldPosition(G.foot.position.clone()), e = O.L.leg + 0.022 - Math.min(seg(HW, w0, w1), seg(HW, w1, w2)); if (O === P) ld = Math.max(ld, e); else od = Math.max(od, e); }
              if (O !== P) { const u = O.torso.worldToLocal(HW.clone()); if (u.y > 0.02 && u.y < O.L.tor * 0.9) od = Math.max(od, O.L.sh * (O.L.belly || 1) * 0.9 - Math.hypot(u.x, u.z / 0.78)); od = Math.max(od, O.L.R * 0.97 - O.head.worldToLocal(HW.clone()).length()); } }
            if (ld > 0.0) add(key('leg'), t, ld * 100); if (od > 0.03) add(key('other'), t, od * 100);
            const gap = q.far; if (q.world && gap > 0.05) add(key('short'), t, gap * 100);
            if (q.el.y > q.sh.y + 0.03 && q.end.y < q.sh.y - 0.02) add(key('up'), t, (q.el.y - q.sh.y) * 100);
            if (q.el.x * k < -0.01) add(key('in'), t, -q.el.x * k * 100);
          }
          const g = P.legs[k], fp = g.foot.position.clone(), kn = g.sh.position.clone(), lv = seen(fp) || seen(kn), m = now.l[k] = { fp, kn, off: !lv, fq: g.foot.quaternion.clone() }, wl = was?.l[k];
          if (wl && lv && !wl.off) { m.v = fp.clone().sub(wl.fp); m.kv = kn.clone().sub(wl.kn); if (wl.v) { const j = Math.max(m.v.clone().sub(wl.v).length(), m.kv.clone().sub(wl.kv).length()) / L.hip; if (j > 0.2) add(`${who}|${side} leg jump`, t, j); } }
        }
        if (was && Math.abs(hp.x) < 1.1 && Math.abs(hp.y) < 1.1) { now.hv = now.head.clone().sub(was.head); now.rv = now.root.clone().sub(was.root); if (was.hv) { const j = now.hv.clone().sub(was.hv).length() / L.R; if (j > 0.3) add(`${who}|head jump`, t, j); const r = now.rv.clone().sub(was.rv).length() / L.R; if (r > 0.45) add(`${who}|body leap`, t, r); } }
        prev.set(P, now);
      }
    }
    return out;
  }, { s, fps: 30 });
  for (const [k, v] of Object.entries(r)) { const [who, what] = k.split('|'); OUT.push({ s, who, what, ...v }); }
}
if (process.env.TRACE) for (const l of await page.evaluate(() => window.TR || [])) if (+l.split(' ')[0] >= from && +l.split(' ')[0] <= to) console.log(l);
const line = (o) => `${o.at.toFixed(2).padStart(6)}  ${o.t0.toFixed(2)}-${o.t1.toFixed(2)}  x${String(o.n).padEnd(3)} ${o.max.toFixed(2).padStart(7)}  ${o.what.padEnd(11)} ${o.who.padEnd(16)} ${o.s.name}`;
fs.writeFileSync(path.join(ROOT, `build/ep${EP}/arms.txt`), OUT.map(line).join('\n') + '\n'); const c = {}; for (const o of OUT) { const w = o.what.replace(/^[LR] /, ''); c[w] = (c[w] || 0) + 1; }
console.log(`${EP}: ${S.length} shots`, JSON.stringify(c)); if (!process.env.QUIET) for (const o of OUT) console.log(line(o)); await b.close(); srv.close(); process.exit(0);
