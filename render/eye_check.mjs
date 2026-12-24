// Does a hand or the caption cover somebody's eyes? Every shot at 15 pictures a second, by numbers (nothing is drawn):
//   EP=chair node render/eye_check.mjs [from] [to]   -> build/ep<EP>/eyes.txt   (look at every entry that is not meant: a face without eyes says nothing)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FILM = path.join(ROOT, 'film'), EP = process.env.EP || 'shadow', [from = 0, to = 1e9] = process.argv.slice(2).map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(FILM, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(FILM) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 108, height: 192 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.addInitScript(() => { window.DRY = 1; });
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?render=1&w=108&h=192&ep=${EP}&qa=1`); await page.waitForFunction(() => window.FILM && (window.FILM.ready || window.FILM.error), null, { timeout: 240000 });
const er = await page.evaluate(() => window.FILM.error); if (er) { console.log(er); process.exit(1); }
const EPJS = `/js/ep${EP}/shots.js`, SH = (await page.evaluate(() => window.FILM.SHOTS.map((s) => ({ t0: s.t0, t1: s.t1, name: s.name })))).filter((s) => s.t1 > from && s.t0 < to), OUT = [];
for (const s of SH) {
  const r = await page.evaluate(async ({ s, EPJS }) => {
    const { overlay } = await import(EPJS), F = window.FILM, cam = window.__CAM, out = {}, D = Math.PI / 180, near = (o) => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    const palm = (H) => { let n = 0; const w = H.position.clone().set(0, 0, 0); H.traverse((o) => { if (o.isMesh && o.geometry) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); w.add(o.localToWorld(o.geometry.boundingSphere.center.clone())); n++; } }); return n ? w.divideScalar(n) : H.getWorldPosition(w); }; // the middle of the hand with its fingers
    const add = (key, t, v) => { const a = out[key] ||= { n: 0, max: 0, at: t, t0: t, t1: t }; a.n++; a.t1 = t; if (v > a.max) { a.max = v; a.at = t; } };
    for (let f = Math.round(s.t0 * 15); f < Math.round(s.t1 * 15); f++) {
      const t = f / 15 + 1e-4; window.ARMQA = new Set(); F.renderAt(t); cam.updateMatrixWorld(); const cap = overlay(t)[0], ALL = [...window.ARMQA].filter((P) => near(P.root) && !P.flatOnly && !P.isShade);
      for (const P of ALL) {
        const R = P.L.R, c = P.head.getWorldPosition(P.head.position.clone()), big = R / c.distanceTo(cam.position) / Math.tan(cam.fov / 2 * D); if (big < 0.09) continue; const who = P.id.replace(/#.*$/, '');
        for (const k of [-1, 1]) {
          const l = c.clone().set(Math.sin(21 * k * D) * R, Math.sin(-3 * D) * R, Math.cos(21 * D) * R * 0.97), e = P.head.localToWorld(l.clone()), nrm = e.clone().sub(c).normalize(), to = cam.position.clone().sub(e).normalize(); if (nrm.dot(to) < 0.2) continue;
          const q = e.clone().project(cam); if (Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.95) continue;
          if (cap) { const hw = cap.text.length * cap.size * 0.25 / 540, d = Math.abs(q.y - (1 - 2 * cap.y)); if (Math.abs(q.x) < hw && d < 0.05 + 0.1 * big) add(who + '|caption', t, 1 - d / (0.05 + 0.1 * big)); }
          const L = e.distanceTo(cam.position), ray = e.clone().sub(cam.position).normalize();
          for (const O of ALL) for (const m of [-1, 1]) { const H = O.arms[m].hand, w = palm(H), z = w.clone().sub(cam.position).dot(ray); if (z > L - 0.02 || z < 0.1) continue; const d = w.distanceTo(cam.position.clone().addScaledVector(ray, z)), rr = 0.075 * (O.L.R / 0.3) + 0.17 * R; if (d < rr) add(who + '|' + (O === P ? 'own hand' : 'hand of ' + O.id.replace(/#.*$/, '')), t, 1 - d / rr); }
        }
      }
    }
    return out;
  }, { s, EPJS });
  for (const [k, v] of Object.entries(r)) { const [who, what] = k.split('|'); OUT.push(`${v.at.toFixed(2).padStart(6)}  ${v.t0.toFixed(2)}-${v.t1.toFixed(2)}  x${String(v.n).padEnd(3)} ${v.max.toFixed(2)}  ${what.padEnd(20)} ${who.padEnd(14)} ${s.name}`); }
}
fs.writeFileSync(path.join(ROOT, `build/ep${EP}/eyes.txt`), OUT.join('\n') + '\n'); console.log(`== ${EP}`); console.log(OUT.join('\n')); await b.close(); srv.close(); process.exit(0);
