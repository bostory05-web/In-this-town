// Offline renderer for the 2D cartoon: serves cartoon/ locally, drives it in headless Chromium, pipes frames to ffmpeg.
//   node cartoon/render.mjs stills <t> <t> ...        → build/cartoon/<ep>/stills/*.png
//   node cartoon/render.mjs page <page.html> <name>  → build/cartoon/<name>.png (a sheet page that exposes window.SHEET)
//   node cartoon/render.mjs cues                      → build/cartoon/<ep>/cues.json (sound cue list for the mixer)
//   node cartoon/render.mjs video [workers]           → build/cartoon/<ep>/video.mp4 (silent, parallel chunks)
// env: EP (default ep01), FPS (30), SCALE (0.5 for quick previews); frame size comes from the episode (SIZE, default 1080x1920)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || '/opt/node22/lib/node_modules', 'playwright'))); }

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(ROOT, '..');
const EP = process.env.EP || 'ep01';
const FPS = +(process.env.FPS || 30);
const SCALE = +(process.env.SCALE || 1);
const W = Math.round(1920 * SCALE), H = Math.round(1920 * SCALE); // viewport only; the canvas takes the episode's SIZE
const BUILD = path.join(REPO, 'build', 'cartoon', EP);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.wav': 'audio/wav' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openFilm(browser, port) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?render=1&ep=${EP}&scale=${SCALE}`);
  await page.waitForFunction(() => window.FILM && (window.FILM.ready || window.FILM.error), null, { timeout: 120000 });
  const err = await page.evaluate(() => window.FILM.error);
  if (err) throw new Error(err);
  return page;
}
async function grab(page, t, type = 'jpeg') {
  const data = await page.evaluate(({ t, type }) => { window.FILM.renderAt(t); return document.getElementById('c').toDataURL(type === 'png' ? 'image/png' : 'image/jpeg', 0.96); }, { t, type });
  return Buffer.from(data.split(',')[1], 'base64');
}

const [mode = 'stills', ...rest] = process.argv.slice(2);
const srv = await serve();
const port = srv.address().port;
const browser = await chromium.launch();
try {
  if (mode === 'stills') {
    const page = await openFilm(browser, port);
    const dir = path.join(BUILD, process.env.STILLS || 'stills'); fs.mkdirSync(dir, { recursive: true });
    const times = rest.length ? rest.map(Number) : (await page.evaluate(() => window.FILM.SHOTS)).map((s) => +(s.t0 + (s.t1 - s.t0) * 0.5).toFixed(2));
    for (const t of times) {
      const f = path.join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`);
      fs.writeFileSync(f, await grab(page, t, 'png')); console.log(f);
    }
  } else if (mode === 'page') {
    const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
    page.on('pageerror', (e) => console.error('[pageerror]', e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
    await page.goto(`http://127.0.0.1:${port}/${rest[0]}`);
    await page.waitForFunction(() => window.SHEET && (window.SHEET.ready || window.SHEET.error), null, { timeout: 60000 });
    const err = await page.evaluate(() => window.SHEET.error); if (err) throw new Error(err);
    const names = await page.evaluate(() => window.SHEET.names || null);
    if (names) { // a page with several pictures: rest[1] is the output folder
      const dir = path.resolve(REPO, rest[1] || 'build/cartoon/plates'); fs.mkdirSync(dir, { recursive: true });
      for (const n of names) { const d = await page.evaluate((n) => window.SHEET.render(n), n); const f = path.join(dir, `${n}.png`); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f); }
    } else {
      const out = path.resolve(REPO, rest[1] && rest[1].includes('/') ? rest[1] : path.join('build', 'cartoon', `${rest[1] || 'sheet'}.png`)); fs.mkdirSync(path.dirname(out), { recursive: true });
      const data = await page.evaluate(() => window.SHEET.png());
      fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); console.log(out);
    }
  } else if (mode === 'cues') {
    const page = await openFilm(browser, port);
    const info = await page.evaluate(() => ({ duration: window.FILM.DURATION, fps: window.FILM.FPS, shots: window.FILM.SHOTS, cues: window.FILM.CUES, music: window.FILM.MUSIC, ambience: window.FILM.AMB || [] }));
    fs.mkdirSync(BUILD, { recursive: true });
    fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify(info, null, 1));
    console.log('wrote', path.join(BUILD, 'cues.json'), info.cues.length, 'cues', info.duration, 's');
  } else if (mode === 'video') {
    const workers = +(rest[0] || 4);
    const probe = await openFilm(browser, port);
    const dur = +(process.env.TO || await probe.evaluate(() => window.FILM.DURATION));
    const from0 = +(process.env.FROM || 0);
    await probe.close();
    const N = Math.round((dur - from0) * FPS);
    fs.mkdirSync(BUILD, { recursive: true });
    const per = Math.ceil(N / workers);
    const t0 = Date.now();
    const parts = await Promise.all(Array.from({ length: workers }, async (_, w) => {
      const a = w * per, b = Math.min(N, a + per);
      if (a >= b) return null;
      const page = await openFilm(browser, port);
      const out = path.join(BUILD, `part${w}.mp4`);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let i = a; i < b; i++) {
        const buf = await grab(page, from0 + i / FPS);
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
        if (w === 0 && (i - a) % 60 === 0) console.log(`frame ${i - a}/${b - a} (worker 0)  ${((Date.now() - t0) / 1000 / (i - a + 1)).toFixed(2)} s/frame`);
      }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      await page.close();
      return out;
    }));
    const list = path.join(BUILD, 'parts.txt');
    fs.writeFileSync(list, parts.filter(Boolean).map((p) => `file '${p}'`).join('\n'));
    const out = path.join(BUILD, process.env.OUT || 'video.mp4');
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' });
    for (const p of parts.filter(Boolean)) fs.unlinkSync(p);
    console.log('wrote', out, `${N} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally {
  await browser.close(); srv.close();
}
