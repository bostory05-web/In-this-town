// Rendering pipeline:
//   1. bundle the simulation (esbuild)
//   2. render every frame in headless Chromium (parallel workers, each owning whole scenes)
//   3. synthesize the soundtrack from the physics event log
//   4. encode H.264 / AAC MP4 with FFmpeg
//
// Usage:
//   node render/render.mjs                 full render  -> out/gravity_100x.mp4
//   node render/render.mjs --preview 30,90 render selected frames as JPEGs to out/preview
//   node render/render.mjs --workers 3
import { createRequire } from 'module';
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(ROOT, 'build');
const OUT = path.join(ROOT, 'out');
const FPS = 30, FRAMES = 1200;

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

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto('file://' + path.join(BUILD, 'index.html'));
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
  const lo = frames[0], hi = frames[frames.length - 1] + 1;
  const events = await page.evaluate(([a, b]) => window.__events(a, b), [lo, hi]);
  const qc = await page.evaluate(() => window.__qc());
  await browser.close();
  return { events, qc };
}

async function main() {
  await bundle();
  if (preview) {
    const dir = path.join(OUT, 'preview');
    fs.mkdirSync(dir, { recursive: true });
    const frames = preview.split(',').map(Number).sort((a, b) => a - b);
    const { events, qc } = await renderFrames(frames, dir, 'preview');
    fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify(events, null, 0));
    console.log('preview done', frames.length, 'frames; events', events.length, 'penetrations', qc.penetrations);
    return;
  }

  const framesDir = path.join(BUILD, 'frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  let [a, b] = range ? range.split('-').map(Number) : [0, FRAMES];

  // Split on scene boundaries so each worker owns whole scenes (deterministic state).
  const bounds = [0, 3, 8, 11, 14, 17, 21, 25, 29, 40].map((s) => s * FPS);
  const segs = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const s = Math.max(a, bounds[i]), e = Math.min(b, bounds[i + 1]);
    if (e > s) segs.push([s, e]);
  }
  // cost weight: later scenes have many more bodies
  const cost = (s) => (s[1] - s[0]) * (s[0] >= 29 * FPS ? 1.6 : 1);
  const groups = Array.from({ length: workers }, () => ({ frames: [], cost: 0 }));
  for (const s of [...segs].sort((x, y) => cost(y) - cost(x))) {
    const gmin = groups.reduce((m, g) => (g.cost < m.cost ? g : m));
    for (let f = s[0]; f < s[1]; f++) gmin.frames.push(f);
    gmin.cost += cost(s);
  }
  for (const g of groups) g.frames.sort((x, y) => x - y);
  const t0 = Date.now();
  const results = await Promise.all(groups.filter((g) => g.frames.length).map((g, i) => renderFrames(g.frames, framesDir, 'w' + i)));
  console.log(`rendered ${b - a} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const events = results.flatMap((r) => r.events).sort((x, y) => x.t - y.t);
  const qc = { penetrations: results.reduce((s, r) => s + r.qc.penetrations, 0), maxBodies: Math.max(...results.map((r) => r.qc.maxBodies)) };
  const gravityLog = [];
  for (const r of results) r.qc.gravityLog.forEach((v, i) => { if (v !== null && v !== undefined) gravityLog[i] = v; });
  fs.writeFileSync(path.join(BUILD, 'events.json'), JSON.stringify(events));
  fs.writeFileSync(path.join(OUT, 'qc_report.json'), JSON.stringify({ frames: b - a, events: events.length, impacts: events.filter((e) => e.type === 'impact').length, breaks: events.filter((e) => e.type === 'break').length, ...qc, gravityPerSecond: gravityLog.filter((_, i) => i % FPS === 0) }, null, 2));

  // audio
  const wav = path.join(BUILD, 'audio.wav');
  execFileSync('node', [path.join(ROOT, 'audio/synth.mjs'), path.join(BUILD, 'events.json'), wav, String((b - a) / FPS), String(a / FPS)], { stdio: 'inherit' });

  const mp4 = path.join(OUT, range ? `test_${a}_${b}.mp4` : 'gravity_100x.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-start_number', String(a), '-i', path.join(framesDir, 'f_%05d.jpg'), '-i', wav,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(FPS),
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  console.log('wrote', mp4);
}

main().catch((e) => { console.error(e); process.exit(1); });
