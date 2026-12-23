// Z-fight scan for a Short: every shot is rendered at a few moments, each time again with the camera moved by a hair (0.03 mm). Real surfaces look the
// same; two surfaces in the same place swap colours in patches. Prints shot, time, pixels, and where; writes marked pictures for the bad ones.
//   FROM=40 TO=90 (seconds) EP=shadow node render/shadow_zfight.mjs [part] [parts] [moments per shot]     -> build/ep<EP>/zfight/*.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), FILM = path.join(ROOT, 'film'), EP = process.env.EP || 'shadow', W = +(process.env.W || 540), H = +(process.env.H || 960);
const [part = 0, parts = 1, mom = 3] = process.argv.slice(2).map(Number), OUT = path.join(ROOT, `build/ep${EP}/zfight`); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(FILM, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(FILM) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?render=1&w=${W}&h=${H}&ep=${EP}&qa=1&nocap=1`); await page.waitForFunction(() => window.FILM && (window.FILM.ready || window.FILM.error), null, { timeout: 120000 });
const er = await page.evaluate(() => window.FILM.error); if (er) { console.log(er); process.exit(1); }
const S = await page.evaluate(() => window.FILM.SHOTS.map((s) => ({ t0: s.t0, t1: s.t1, name: s.name }))); let bad = 0;
for (let i = 0; i < S.length; i++) {
  if (i % parts !== part || S[i].t1 < +(process.env.FROM || 0) || S[i].t0 > +(process.env.TO || 1e9)) continue;
  for (let j = 0; j < mom; j++) {
    const s = S[i], t = s.t0 + (s.t1 - s.t0) * (j + 0.5) / mom;
    const r = await page.evaluate((t) => {
      const c = document.getElementById('c'), k = window.__k || (window.__k = document.createElement('canvas')); k.width = c.width; k.height = c.height; const x = k.getContext('2d', { willReadFrequently: true });
      const shot = (n) => { window.CAMNUDGE = n && ((cam) => { cam.translateX(n * 0.00003); cam.translateY(-n * 0.00003); cam.translateZ(n * 0.00005); }); window.FILM.renderAt(t); x.drawImage(c, 0, 0); return x.getImageData(0, 0, k.width, k.height).data; };
      const a = shot(0), p = shot(1), q = shot(-1), w = k.width, h = k.height, m = new Uint8Array(w * h);
      for (let i = 0; i < m.length; i++) { const d = (u) => Math.max(Math.abs(a[i * 4] - u[i * 4]), Math.abs(a[i * 4 + 1] - u[i * 4 + 1]), Math.abs(a[i * 4 + 2] - u[i * 4 + 2])); m[i] = Math.max(d(p), d(q)) > 22 ? 1 : 0; }
      const cell = 12, L = []; let n = 0; for (let y = 0; y + cell <= h; y += cell) for (let X = 0; X + cell <= w; X += cell) { let s = 0; for (let v = 0; v < cell; v++) for (let u = 0; u < cell; u++) s += m[(y + v) * w + X + u]; if (s >= 9) { L.push([X, y, s]); n += s; } }
      if (!n) return { n }; x.drawImage(c, 0, 0); x.strokeStyle = '#ff00ff'; x.lineWidth = 2; for (const [X, y] of L) x.strokeRect(X - 3, y - 3, cell + 6, cell + 6);
      return { n, L: L.sort((a, b) => b[2] - a[2]).slice(0, 5), png: k.toDataURL('image/jpeg', 0.85) };
    }, t);
    if (r.n) { bad++; console.log(`${t.toFixed(2)}  ${String(r.n).padStart(5)} px  ${s.name}  at ${r.L.map((q) => q.join(',')).join(' ')}`); fs.writeFileSync(path.join(OUT, `z${t.toFixed(2).padStart(6, '0')}.jpg`), Buffer.from(r.png.split(',')[1], 'base64')); }
  }
}
console.log(`part ${part}: ${bad} pictures with fighting surfaces`); await b.close(); srv.close(); process.exit(0);
