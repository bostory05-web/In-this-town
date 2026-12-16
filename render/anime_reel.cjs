// Renders the anime voice audition reel: film/animereel.html, one frame per 1/24 s, piped into ffmpeg with the soundtrack.
//   NODE_PATH=$(npm root -g) node render/anime_reel.cjs build/brothers/reel <out.mp4>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), FILM = path.join(ROOT, 'film'); const [dir, out] = process.argv.slice(2);
const R = JSON.parse(fs.readFileSync(path.join(dir, 'reel.json'))); const FPS = 24, N = Math.ceil(R.dur * FPS);
const T = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const p = path.join(FILM, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
srv.listen(0, async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  pg.on('pageerror', (e) => console.error('ERR', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/animereel.html`); await pg.waitForFunction(() => window.DONE);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', path.join(dir, 'soundtrack.wav'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < N; f++) {
    const t = f / FPS; let q = R.seq[0];
    for (const s of R.seq) if (t >= s.at - 0.9) q = s;   // the card changes a little before each take
    const i = Math.floor((t - q.at) * FPS); const mouth = i >= 0 && i < q.m.length ? q.m[i] : 0;
    const bt = (t * 0.31) % 1; const blink = bt < 0.03 ? 1 - Math.abs(bt / 0.015 - 1) : 0;
    await pg.evaluate((a) => window.frame(a), { id: q.id, opt: q.opt, mouth, blink, t, line: q.line });
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 }); ff.stdin.write(buf);
  }
  ff.stdin.end(); ff.on('close', async () => { await b.close(); srv.close(); console.log('wrote', out); });
});
