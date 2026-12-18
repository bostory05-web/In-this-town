// Rendering pipeline:
//   1. bundle the simulation (esbuild)
//   2. render every frame in headless Chromium (parallel workers; every frame is a
//      pure function of time, so workers take contiguous frame ranges)
//   3. synthesize the soundtrack from the edit + physics event list
//   4. encode H.264 / AAC MP4 with FFmpeg
//
// Usage:
//   node render/render.mjs                  full render -> out/galton_board.mp4
//   node render/render.mjs --preview 30,90  selected frames as JPEGs to out/preview
//   node render/render.mjs --workers 3
import { createRequire } from 'module';
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import http from 'http';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(ROOT, 'build');
const OUT = path.join(ROOT, 'out');
const FPS = 30;

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const preview = opt('--preview', null);
const workers = +opt('--workers', 3);
const range = opt('--range', null); // e.g. 0-90 for partial test renders

fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

async function bundle() {
  await build({
    entryPoints: [path.join(ROOT, 'src/main.js')], bundle: true, format: 'iife', outfile: path.join(BUILD, 'bundle.js'),
    loader: { '.woff2': 'dataurl' }, minify: false, logLevel: 'warning',
  });
  fs.writeFileSync(path.join(BUILD, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000"><script src="bundle.js"></script></body></html>');
}

// static server for the bundle + precomputed simulation data
let server, PORT;
function serve() {
  return new Promise((res) => {
    server = http.createServer((req, rsp) => {
      const f = path.join(BUILD, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(BUILD) || !fs.existsSync(f)) { rsp.writeHead(404); return rsp.end(); }
      const type = f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream';
      rsp.writeHead(200, { 'content-type': type }); fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => { PORT = server.address().port; res(); });
  });
}

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.evaluate(() => window.__init());
  return page;
}

const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'] });

async function renderFrames(frames, dir, label) {
  const browser = await launch();
  const page = await openPage(browser);
  const t0 = Date.now();
  for (let k = 0; k < frames.length; k++) {
    const f = frames[k];
    const data = await page.evaluate((f) => window.__frame(f), f);
    fs.writeFileSync(path.join(dir, `f_${String(f).padStart(5, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
    if (k % 30 === 0) console.log(`[${label}] frame ${f} (${k + 1}/${frames.length}) ${((Date.now() - t0) / (k + 1) / 1000).toFixed(2)}s/frame`);
  }
  const events = await page.evaluate(() => window.__events());
  const info = await page.evaluate(() => window.__info());
  await browser.close();
  return { events, info };
}

async function main() {
  await bundle();
  await serve();
  if (preview) {
    const dir = path.join(OUT, 'preview');
    fs.mkdirSync(dir, { recursive: true });
    const frames = preview.split(',').map(Number).sort((a, b) => a - b);
    const { info } = await renderFrames(frames, dir, 'preview');
    fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info, null, 1));
    console.log('preview done; total video', info.total.toFixed(2), 's =', info.frames, 'frames');
    server.close();
    return;
  }
  // ask the page how long the edit is
  const browser = await launch();
  const page = await openPage(browser);
  const info = await page.evaluate(() => window.__info());
  await browser.close();
  const FRAMES = info.frames;
  const framesDir = path.join(BUILD, 'frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const per = Math.ceil(FRAMES / workers);
  const groups = Array.from({ length: workers }, (_, i) => Array.from({ length: Math.max(0, Math.min(FRAMES, (i + 1) * per) - i * per) }, (_, k) => i * per + k)).filter((g) => g.length);
  const t0 = Date.now();
  const results = await Promise.all(groups.map((g, i) => renderFrames(g, framesDir, 'w' + i)));
  console.log(`rendered ${FRAMES} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const events = results[0].events;
  fs.writeFileSync(path.join(BUILD, 'events.json'), JSON.stringify(events));
  fs.writeFileSync(path.join(OUT, 'edit_report.json'), JSON.stringify({ duration: info.total, frames: FRAMES, shots: info.shots, impacts: info.impacts, hist: info.impacts }, null, 1));
  const wav = path.join(BUILD, 'audio.wav');
  execFileSync('node', [path.join(ROOT, 'audio/synth.mjs'), path.join(BUILD, 'events.json'), wav, String(FRAMES / FPS)], { stdio: 'inherit' });
  const mp4 = path.join(OUT, 'galton_board.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(framesDir, 'f_%05d.jpg'), '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-af', 'acompressor=threshold=-22dB:ratio=4:attack=5:release=150:makeup=4,loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  console.log('wrote', mp4);
  server.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
