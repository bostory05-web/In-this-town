// Test sheets of the thin-ink look: node render/inksheet.mjs <module under film/js> <out.png> [arg ...]
// The module's default export draws on a canvas and returns it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/usr/local/lib/node_modules/playwright')); }
const FILM = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../film'), T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(FILM, new URL(q.url, 'http://x').pathname); if (!p.startsWith(FILM) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const [mod, out, ...args] = process.argv.slice(2), b = await chromium.launch(), pg = await b.newPage();
pg.on('console', (m) => console.log('[page]', m.text())); pg.on('pageerror', (e) => console.log('[error]', e.message));
await pg.goto(`http://127.0.0.1:${srv.address().port}/inksheet.html?mod=${mod}`); await pg.waitForFunction(() => window.SHEET, null, { timeout: 60000 });
const err = await pg.evaluate(() => window.SHEET.error); if (err) { console.log(err); process.exit(1); }
const d = await pg.evaluate(async (a) => { const c = await window.SHEET.render(...a); return c.toDataURL('image/png'); }, args); fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close(); srv.close();
