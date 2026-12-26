// Offline renderer: serves film/ locally, drives it with headless Chromium and
// pipes frames into ffmpeg.
//   node render/render.mjs stills 0.5 6 9.5 ...     → build/stills/*.png
//   node render/render.mjs video [fps] [from] [to]  → build/video.mp4 (silent)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || '/usr/local/lib/node_modules', 'playwright'))); }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FILM = path.join(ROOT, 'film');
const BUILD0 = path.join(ROOT, 'build');
const W = +(process.env.W || 1280), H = +(process.env.H || 720);
const EP = process.env.EP || '1';
const BUILD = path.join(ROOT, EP === '1' ? 'build' : `build/ep${EP}`);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.json': 'application/json' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(FILM, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(FILM) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function open() {
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => { console.error('[pageerror]', e.message, String(e.stack || '').split('\n').slice(1, 4).join(' ')); if (process.env.NOLOG) process.exit(1); }); // a test stops at once
  await page.addStyleTag({ content: '' }).catch(() => {});
  await page.goto(`http://127.0.0.1:${srv.address().port}/${process.env.PAGE || "index.html"}?render=1&w=${W}&h=${H}&ep=${EP}${process.env.QA ? '&qa=1' : ''}${process.env.NOLOG ? '&nolog=1' : ''}${process.env.VERT ? "&vert=1" : ""}${process.env.EXTRA ? "&" + process.env.EXTRA : ""}`, { timeout: 600000 });
  await page.addStyleTag({ content: 'canvas{width:100vw !important;height:100vh !important}' });
  await page.waitForFunction(() => window.FILM && (window.FILM.ready || window.FILM.error), null, { timeout: 600000 });
  const err = await page.evaluate(() => window.FILM.error);
  if (err) throw new Error(err);
  return { srv, browser, page };
}

// MB=n renders n sub-frames across a 180° shutter and averages them (motion blur).
const MB = +(process.env.MB || 1);
async function grab(page, t, type = 'jpeg') {
  if (MB > 1) {
    const data = await page.evaluate(({ t, n, type, sh }) => {
      const c = document.getElementById('c');
      const acc = window.__acc || (window.__acc = document.createElement('canvas'));
      acc.width = c.width; acc.height = c.height; const x = acc.getContext('2d');
      for (let i = 0; i < n; i++) {
        window.FILM.renderAt(t + ((i + 0.5) / n - 0.5) * sh);
        x.globalAlpha = 1 / (i + 1); x.drawImage(c, 0, 0);
      }
      return acc.toDataURL(type === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    }, { t, n: MB, type, sh: +(process.env.SHUTTER || 0.5 / 24) }); // SHUTTER: seconds the shutter is open
    return Buffer.from(data.split(',')[1], 'base64');
  }
  await page.evaluate((t) => window.FILM.renderAt(t), t);
  const data = await page.evaluate((type) => document.getElementById('c').toDataURL(type === 'png' ? 'image/png' : 'image/jpeg', 0.95), type);
  return Buffer.from(data.split(',')[1], 'base64');
}

const [mode = 'stills', ...rest] = process.argv.slice(2);
const { srv, browser, page } = await open();
try {
  if (mode === 'stills') {
    const dir = path.join(BUILD, process.env.STILLS || 'stills'); fs.mkdirSync(dir, { recursive: true });
    const times = rest.length ? rest.map(Number) : (await page.evaluate(() => window.FILM.SHOTS)).map((s) => +(s.t0 + (s.t1 - s.t0) * 0.6).toFixed(2));
    for (const t of times) {
      const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`);
      fs.writeFileSync(f, await grab(page, t, 'png'));
      console.log(f);
    }
  } else if (mode === 'shots') { // the shot list: t0 t1 set name, one a line
    for (const s of await page.evaluate(() => window.FILM.SHOTS)) console.log(process.env.FRAMES ? `${Math.ceil(s.t0 * 24 - 1e-6)}\t${s.name}` : `${s.t0.toFixed(2)}\t${s.t1.toFixed(2)}\t${s.set}\t${s.name}`);
    const ev = await page.evaluate(() => window.EV || null); if (ev) fs.writeFileSync(path.join(BUILD, 'events.json'), JSON.stringify(ev)); // exact times of doors, hits, jumps for the sound
  } else if (mode === 'ref') {
    const dir = path.join(ROOT, 'output', process.env.REFDIR || 'reference'); fs.mkdirSync(dir, { recursive: true });
    await page.goto(page.url().replace(/index\.html.*/, process.env.REFPAGE || 'reference.html'));
    await page.waitForFunction(() => window.REF && window.REF.ready, null, { timeout: 120000 });
    for (const n of await page.evaluate(() => window.REF.sheets)) {
      const data = await page.evaluate((n) => window.REF.render(n), n);
      const f = path.join(dir, `${n}.png`); fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64')); console.log(f);
    }
  } else if (mode === 'thumb') {
    const dir = path.join(BUILD0, 'thumb'); fs.mkdirSync(dir, { recursive: true });
    await page.goto(page.url().replace(/index\.html.*/, process.env.THUMBPAGE || 'thumbnail.html'), { timeout: 600000 });
    await page.waitForFunction(() => window.THUMB && window.THUMB.ready, null, { timeout: 600000 });
    const names = rest.length ? rest : await page.evaluate(() => window.THUMB.variants);
    for (const n of names) {
      const data = await page.evaluate((n) => window.THUMB.render(n), n);
      const f = path.join(dir, `${n}.png`); fs.writeFileSync(f, Buffer.from(data.split(',')[1], 'base64')); console.log(f);
    }
  } else if (mode === 'zcheck') {
    // Flicker check: render t-1/24, t, t+1/24. A pixel that jumps and then jumps back is
    // flicker (z-fighting, crawling shadow edges); real motion doesn't return. Writes heatmaps.
    const dir = path.join(BUILD, 'zcheck'); fs.mkdirSync(dir, { recursive: true });
    const times = rest.length ? rest.map(Number) : (await page.evaluate(() => window.FILM.SHOTS)).flatMap((s) => [0.25, 0.75].map((f) => +(s.t0 + (s.t1 - s.t0) * f).toFixed(3)));
    const report = [];
    for (const t of times) {
      const r = await page.evaluate(async (t) => {
        const c = document.getElementById('c');
        const read = () => { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const x = k.getContext('2d'); x.drawImage(c, 0, 0); return x.getImageData(0, 0, k.width, k.height); };
        window.FILM.renderAt(t - 1 / 24); const a = read();
        const name = window.FILM.renderAt(t); const b = read();
        window.FILM.renderAt(t + 1 / 24); const c2 = read();
        const out = new ImageData(a.width, a.height); let hot = 0;
        const L = (d, i) => (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3;
        for (let i = 0; i < a.data.length; i += 4) {
          const la = L(a, i), lb = L(b, i), lc = L(c2, i);
          const h = Math.abs(la - lb) > 26 && Math.abs(lb - lc) > 26 && Math.abs(la - lc) < 13; if (h) hot++;
          const g = lb / 2;
          out.data[i] = h ? 255 : g; out.data[i + 1] = h ? 0 : g; out.data[i + 2] = h ? 255 : g; out.data[i + 3] = 255;
        }
        const k = document.createElement('canvas'); k.width = a.width; k.height = a.height; k.getContext('2d').putImageData(out, 0, 0);
        return { name, hot, frac: hot / (a.width * a.height), png: hot ? k.toDataURL('image/png') : null };
      }, t);
      report.push({ t, name: r.name, hot: r.hot, frac: +r.frac.toFixed(5) });
      if (r.png && r.frac > 0.0002) fs.writeFileSync(path.join(dir, `z${t.toFixed(2).padStart(7, '0')}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
      console.log(`${t.toFixed(2).padStart(7)}  ${String(r.hot).padStart(6)} px  ${(r.frac * 100).toFixed(3)}%  ${r.name}`);
    }
    fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 1));
  } else if (mode === 'video') {
    const fps = +(rest[0] || 24), from = +(rest[1] || 0);
    const dur = await page.evaluate(() => window.FILM.DURATION);
    const to = +(rest[2] || dur);
    const out = path.join(BUILD, rest[3] || 'video.mp4');
    fs.mkdirSync(BUILD, { recursive: true });
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', process.env.X264 || 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((to - from) * fps);
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await grab(page, from + i / fps);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 48 === 0) console.log(`frame ${i}/${n}  ${(from + i / fps).toFixed(2)}s  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)}s/frame`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log('wrote', out);
  } else if (mode === 'pick') { // what is under a pixel (as shares of the picture): node render.mjs pick <t> <u> <v>
    console.log(await page.evaluate(([t, u, v]) => { window.FILM.renderAt(t); const o = [], c = window.__CAM; for (const st of window.LV) { if (!st.cam) continue; const rc = new window.THREE.Raycaster(); rc.setFromCamera(new window.THREE.Vector2(u * 2 - 1, 1 - v * 2), c); st.scene.updateMatrixWorld(true); const m = []; st.scene.traverse((q) => { if (q.isInstancedMesh && q.material.side === 0) m.push(q); }); for (const h of rc.intersectObjects(m, false).slice(0, 6)) { const M = new window.THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, M); const e = M.elements, A = h.object.geometry.attributes; o.push([st.mood, h.distance.toFixed(5), 'i' + h.instanceId, 'lv' + A.aZ.array[h.instanceId], 'k' + A.aK.array[h.instanceId], 'n ' + h.face.normal.toArray(), 'pos ' + [e[12], e[13], e[14]].map((x) => x.toFixed(3)), 'size ' + [e[0], e[5], e[10]].map((x) => x.toFixed(3))].join('  ')); } o.push('--'); } return o.join('\n'); }, rest.map(Number)));
  } else if (mode === 'lint') {
    // surfaces that nearly share a plane (0.1 to 4 mm apart, facing the same way, overlapping): node render.mjs lint <t> [min overlap m2]
    console.log(await page.evaluate(([t, mn]) => { window.FILM.renderAt(t); const out = []; let k = 0; for (const st of window.LV) { k++; for (const L of st.zlv.values()) for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j]; for (let x = 0; x < 3; x++) for (const s of [0, 3]) { const d = Math.abs(a[x + s] - b[x + s]); if (d > 0.004 || (d < 1e-4 && a[6] !== b[6])) continue; const o = [0, 1, 2].filter((q) => q !== x).map((q) => Math.min(a[q + 3], b[q + 3]) - Math.max(a[q], b[q]) - 0.012); if (o[0] < 0.01 || o[1] < 0.01 || o[0] * o[1] < mn) continue; out.push([d.toFixed(5), 'xyz'[x] + (s ? '+' : '-'), 'st' + k + ' ' + (st.mood ?? ''), 'lv ' + a[6] + '/' + b[6], a.slice(0, 6).map((v) => v.toFixed(2)).join(','), b.slice(0, 6).map((v) => v.toFixed(2)).join(',')].join('  ')); } } } return out.length + ' near-coplanar pairs\n' + out.slice(0, 60).join('\n'); }, [+rest[0] || 0, +(rest[1] || 0.0005)]));
  } else if (mode === 'zfight') {
    // The exact z-fight test: node render.mjs zfight <from> <to> <step> [tag]. Every frame is drawn four times, the camera moved by 0.04 mm
    // (the same picture, other depth rounding): a pixel that differs has two surfaces fighting for it. Prints the frames above 0.004 %.
    const from = +rest[0], to = +rest[1], step = +(rest[2] || 0.5), dir = path.join(BUILD, 'zfight', rest[3] || `${from}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let n = 0, bad = 0;
    for (let t = from; t < to - 1e-6; t += step) { const r = await page.evaluate((t) => { const c = document.getElementById('c'), k = window.__zk || (window.__zk = document.createElement('canvas')); k.width = c.width; k.height = c.height; const x = k.getContext('2d', { willReadFrequently: true }), rd = (q) => { window.CAMNUDGE = q ? (cam) => { cam.position.x += q[0] * 4e-5; cam.position.y += q[1] * 4e-5; cam.position.z += q[2] * 4e-5; } : null; const name = window.FILM.renderAt(t); x.drawImage(c, 0, 0); return { name, d: x.getImageData(0, 0, k.width, k.height).data }; };
        const a = rd(0), R = [rd([1, 0.6, -0.8]), rd([-0.7, -1, 0.5]), rd([0.3, -0.5, 1])]; window.CAMNUDGE = null; const im = new ImageData(k.width, k.height); let hot = 0; const ex = []; for (let i = 0; i < a.d.length; i += 4) { let m = 0; for (const b of R) m = Math.max(m, Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2])); const h = m > 14; if (h && ++hot % 97 === 1 && ex.length < 4) ex.push(`${(i / 4) % k.width},${(i / 4 / k.width) | 0}: ` + [a, ...R].map((q) => [...q.d.slice(i, i + 3)].join('/')).join(' ')); im.data[i] = h ? 255 : a.d[i] * 0.55; im.data[i + 1] = h ? 0 : a.d[i + 1] * 0.55; im.data[i + 2] = h ? 255 : a.d[i + 2] * 0.55; im.data[i + 3] = 255; }
        let blob = 0; { const W = k.width, H = k.height, q = im.data, on = (x, y) => q[(y * W + x) * 4] === 255 && q[(y * W + x) * 4 + 1] === 0 && q[(y * W + x) * 4 + 2] === 255 ? 1 : 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (on(x, y)) { let c = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) c += on(x + i, y + j); if (c > 4) blob++; } hot = blob; } // single pixels along an edge are only rounding: count real patches
        const f = hot / (k.width * k.height); let png = null; if (f > 0.00004) { x.putImageData(im, 0, 0); png = k.toDataURL('image/png'); } return { name: a.name, hot, f, png, ex }; }, t); n++;
      if (r.png) { bad++; fs.writeFileSync(path.join(dir, `f${t.toFixed(2).padStart(7, '0')}.png`), Buffer.from(r.png.split(',')[1], 'base64')); console.log(`${t.toFixed(2).padStart(7)}  ${String(r.hot).padStart(6)} px  ${(r.f * 100).toFixed(3)}%  ${r.name}${process.env.EX ? '\n   ' + r.ex.join('\n   ') : ''}`); } }
    console.log(`ZFIGHT ${from}-${to}: ${bad} of ${n} frames`);
  } else if (mode === 'first') {
    // The first picture of every shot: node render.mjs first <framesfile> [from] [to]. It is drawn right after the last picture of the shot before and then once more:
    // if the two differ, something (light, a pose) still came from the shot before: a flash of one frame at the cut.
    const L = fs.readFileSync(rest[0], 'utf8').split('\n').filter((q) => /^\d/.test(q)).map((q) => +q.split('\t')[0]), a0 = +(rest[1] || 0), a1 = +(rest[2] || 1e9); let n = 0, bad = 0;
    for (const f of L) { if (f < 1 || f < a0 || f >= a1) continue; n++; const r = await page.evaluate((f) => { const c = document.getElementById('c'), k = window.__zk || (window.__zk = document.createElement('canvas')); k.width = c.width; k.height = c.height; const x = k.getContext('2d', { willReadFrequently: true });
        const rd = (q) => { const name = window.FILM.renderAt((q + 0.02) / 24); x.drawImage(c, 0, 0); return { d: x.getImageData(0, 0, k.width, k.height).data, name }; }; rd(f - 1); const a = rd(f), b = rd(f); let h = 0; for (let i = 0; i < a.d.length; i += 4) if (Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2])) > 10) h++; return { name: a.name, f: h / (k.width * k.height) }; }, f);
      if (r.f > 0.0004) { bad++; console.log(`${String(f).padStart(6)} ${(f / 24).toFixed(2).padStart(8)}  ${(r.f * 100).toFixed(2)}%  ${r.name}`); } }
    console.log(`FIRST ${a0}-${a1}: ${bad} of ${n} shots`);
  } else if (mode === 'zscan') {
    // Every-frame flicker scan: QA=1 W=480 H=270 node render.mjs zscan <from> <to> [tag]
    // Renders consecutive 1/24 s frames; a pixel that jumps and jumps back (a→b→≈a) is flicker.
    // Also collects hand-contact gaps that shots report in window.QAC. Writes build/epN/zscan/<tag>.json
    // and heatmaps (zNNNN.png) for frames above the threshold.
    const from = +rest[0], to = +rest[1], tag = rest[2] || `${from}-${to}`;
    const dir = path.join(BUILD, 'zscan'); fs.mkdirSync(dir, { recursive: true });
    const n = Math.round((to - from) * 24), rep = []; const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const t = from + i / 24;
      const r = await page.evaluate((t) => {
        const c = document.getElementById('c'); const name = window.FILM.renderAt(t);
        const k = window.__zk || (window.__zk = document.createElement('canvas')); k.width = c.width; k.height = c.height;
        const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, k.width, k.height).data;
        const L = new Uint8Array(d.length / 4); for (let j = 0; j < L.length; j++) L[j] = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3;
        const H = window.__zh || (window.__zh = []); H.push({ L, name }); if (H.length > 3) H.shift();
        const gaps = (window.QAC || []).slice();
        if (H.length < 3 || H[0].name !== H[2].name) return { name, hot: 0, gaps };
        const [a, b, cc] = H; let hot = 0; const flag = new Uint8Array(L.length);
        for (let j = 0; j < L.length; j++) if (Math.abs(a.L[j] - b.L[j]) > 26 && Math.abs(b.L[j] - cc.L[j]) > 26 && Math.abs(a.L[j] - cc.L[j]) < 13) { hot++; flag[j] = 1; }
        let png = null;
        if (hot / L.length > 0.0004) {
          const img = new ImageData(k.width, k.height);
          for (let j = 0; j < L.length; j++) { const g = b.L[j] * 0.5; img.data[j * 4] = flag[j] ? 255 : g; img.data[j * 4 + 1] = flag[j] ? 0 : g; img.data[j * 4 + 2] = flag[j] ? 255 : g; img.data[j * 4 + 3] = 255; }
          x.putImageData(img, 0, 0); png = k.toDataURL('image/png');
        }
        return { name: b.name, hot, frac: hot / L.length, gaps, png };
      }, t);
      const tm = +(t - 1 / 24).toFixed(3);
      const g = r.gaps.length ? Math.max(...r.gaps.map((q) => q.gap)) : 0;
      rep.push({ t: tm, name: r.name, hot: r.hot, gap: +g.toFixed(4), gapWho: r.gaps.length ? r.gaps.reduce((a, b) => (b.gap > a.gap ? b : a)).who : '' });
      if (r.png) fs.writeFileSync(path.join(dir, `z${tm.toFixed(3).padStart(8, '0')}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
      if (i % 96 === 0) console.log(`zscan ${i}/${n}  ${t.toFixed(2)}s  ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)}s/frame`);
    }
    fs.writeFileSync(path.join(dir, `${tag}.json`), JSON.stringify(rep));
    console.log('wrote', path.join(dir, `${tag}.json`));
  } else if (mode === 'gaps') {
    // hand-contact report: every shot sampled at 5 points; worst gap per hand/grip
    const shots = await page.evaluate(() => window.FILM.SHOTS);
    for (const s of shots) {
      const worst = {};
      for (const f of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        const t = s.t0 + (s.t1 - s.t0) * f;
        const q = await page.evaluate((t) => { window.FILM.renderAt(t); return window.QAC || []; }, t);
        for (const { who, gap } of q) worst[who] = Math.max(worst[who] || 0, gap);
      }
      const ks = Object.keys(worst); if (!ks.length) continue;
      console.log(`${s.t0.toFixed(1).padStart(6)}  ${s.name}\n        ` + ks.map((k) => `${k} ${(worst[k] * 1000).toFixed(1)}mm${worst[k] > 0.006 ? ' <<<' : ''}`).join('  '));
    }
  } else if (mode === 'cut') {
    // VERT=1 W=1080 H=1920 node render.mjs cut <segments.json> <out.mp4> [stills]
    // segments: [{from, to, shift, zoom}], film times. Frames are from + i/24; one file for all segments.
    const segs = JSON.parse(fs.readFileSync(rest[0], 'utf8'));
    const out = path.resolve(rest[1]); const stills = rest[2] === 'stills';
    const ff = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now(); let done = 0;
    for (const [si, s] of segs.entries()) {
      await page.evaluate((f) => window.FILM.setFrame(f), { shift: s.shift || 0, zoom: s.zoom, rise: s.rise || 0 });
      const n = Math.round((s.to - s.from) * 24);
      const idx = stills ? [0, Math.floor(n / 2), n - 1] : [...Array(n).keys()];
      for (const i of idx) {
        const t = s.from + i / 24;
        const buf = await grab(page, t, stills ? 'png' : 'jpeg');
        if (stills) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `s${si}_${t.toFixed(2)}.png`), buf); continue; }
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
        if (++done % 48 === 0) console.log(`seg ${si} frame ${done}  ${t.toFixed(2)}s  ${((Date.now() - t0) / 1000 / done).toFixed(2)}s/frame`);
      }
    }
    if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
    console.log('wrote', out);
  }
} finally {
  await browser.close(); srv.close();
}
