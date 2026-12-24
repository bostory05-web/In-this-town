// Does a thing or a person stand in front of somebody's eyes or mouth (a shelf that cuts through the face)? Five looks a second, by numbers (nothing is drawn):
//   EP=candle node render/front_check.mjs [from] [to]   -> build/ep<EP>/front.txt   (3/9 = in 3 of 9 looks; look at every entry that is not meant)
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
const SH = (await page.evaluate(() => window.FILM.SHOTS.map((s) => ({ t0: s.t0, t1: s.t1, name: s.name })))).filter((s) => s.t1 > from && s.t0 < to), OUT = [];
for (const s of SH) {
  const r = await page.evaluate(async ({ s }) => {
    const T = await import('three'), F = window.FILM, cam = window.__CAM, out = {}, D = Math.PI / 180, near = (o) => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; }, R3 = new T.Raycaster(), step = Math.min(0.2, (s.t1 - s.t0) / 4); let N = 0;
    for (let t = s.t0 + step / 2; t < s.t1; t += step) {
      N++; window.ARMQA = new Set(); F.renderAt(t); const ALL = [...window.ARMQA].filter((P) => near(P.root) && !P.flatOnly && !P.isShade); if (!ALL.length) continue; let top = ALL[0].root; while (top.parent) top = top.parent; top.updateMatrixWorld(); cam.updateMatrixWorld(); const all = []; top.traverse((o) => { if (o.isMesh && near(o)) { const m = [].concat(o.material)[0]; if (m.side !== T.BackSide && !m.transparent && m.colorWrite !== false) all.push(o); } });
      for (const P of ALL) {
        const R = P.L.R, c = P.head.getWorldPosition(P.head.position.clone()), big = R / c.distanceTo(cam.position) / Math.tan(cam.fov / 2 * D); if (big < 0.09) continue; const who = P.id.replace(/#.*$/, ''), hit = {};
        for (const [nm, az, el] of [['eye', 21, -3], ['eye', -21, -3], ['mouth', 0, -36]]) {
          const e = P.head.localToWorld(c.clone().set(Math.sin(az * D) * Math.cos(el * D) * R, Math.sin(el * D) * R, Math.cos(az * D) * Math.cos(el * D) * R)), nrm = e.clone().sub(c).normalize(), to = cam.position.clone().sub(e), L = to.length(); if (nrm.dot(to.normalize()) < 0.25) continue; const q = e.clone().project(cam); if (Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.95) continue;
          R3.set(cam.position, e.clone().sub(cam.position).normalize()); R3.near = 0.02; R3.far = L - 0.06; const h = R3.intersectObjects(all, false).find((h) => { let o = h.object; while (o) { if (o === P.root) return false; o = o.parent; } return true; });
          if (h) { let o = h.object, id = ''; while (o) { const A = ALL.find((A) => A.root === o); if (A) { id = A.id.replace(/#.*$/, ''); break; } o = o.parent; } const m = [].concat(h.object.material)[0]; hit[nm] = id || `${h.object.geometry.type.replace('Geometry', '')} #${m.color?.getHexString()} at ${h.point.toArray().map((v) => v.toFixed(1))}`; }
        }
        for (const k in hit) { const a = out[`${who}|${k}`] ||= { n: 0, t0: t, t1: t, w: hit[k] }; a.n++; a.t1 = t; }
      }
    }
    return { out, N };
  }, { s });
  for (const [k, v] of Object.entries(r.out)) { const [who, what] = k.split('|'); OUT.push(`${v.t0.toFixed(2).padStart(6)}-${v.t1.toFixed(2).padEnd(6)} ${v.n}/${r.N}  ${what.padEnd(6)} ${who.padEnd(12)} behind ${v.w.padEnd(48)} ${s.name}`); }
}
fs.writeFileSync(path.join(ROOT, `build/ep${EP}/front.txt`), OUT.join('\n') + '\n'); console.log(`== ${EP}`); console.log(OUT.join('\n')); await b.close(); srv.close(); process.exit(0);
