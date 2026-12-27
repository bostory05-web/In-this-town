// FILM=<folder> node kit/render.mjs stills <dir> t1 t2 ... | video <out> <from frame> <to frame> | events <file>   (env W H FPS SUB SHUT)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = path.dirname(path.dirname(new URL(import.meta.url).pathname)), FILM = process.env.FILM, W = +(process.env.W || 1080), H = +(process.env.H || 1920), FPS = +(process.env.FPS || 60), SUB = +(process.env.SUB || 1), SHUT = +(process.env.SHUT || 0.008);
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(HERE, new URL(q.url, 'http://x').pathname); if (!p.startsWith(HERE) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TY[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 540, height: 960 } });
pg.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) console.error('[page]', m.text().slice(0, 900)); }); pg.on('pageerror', (e) => { console.error('[error]', e.stack?.slice(0, 700)); process.exit(1); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/kit/index.html?film=${FILM}&render=1&w=${W}&h=${H}${process.env.EXTRA || ""}`); await pg.waitForFunction(() => window.READY, null, { timeout: 120000 });
const grab = async (t, ty) => Buffer.from((await pg.evaluate(([t, ty, n, s]) => window.shot(t, ty, n, s), [t, ty, SUB, SHUT])).split(',')[1], 'base64');
const [mode, out, ...a] = process.argv.slice(2);
if (mode === 'stills') { fs.mkdirSync(out, { recursive: true }); for (const t of a) { const t0 = Date.now(); fs.writeFileSync(`${out}/${(+t).toFixed(2).padStart(6, '0')}.jpg`, await grab(+t, 'image/jpeg')); if (process.env.TIME) console.log(t, Date.now() - t0, 'ms'); } }
else if (mode === 'events') fs.writeFileSync(out, JSON.stringify(await pg.evaluate(() => window.EVENTS)));
else { const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] }); const t0 = Date.now();
  for (let f = +a[0]; f < +a[1]; f++) { if (!ff.stdin.write(await grab(f / FPS, 'image/jpeg'))) await new Promise((r) => ff.stdin.once('drain', r)); if ((f - a[0]) % 60 === 0) console.log(f, ((Date.now() - t0) / 1000 / (f - a[0] + 1)).toFixed(2)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('done', out); }
await br.close(); srv.close();
