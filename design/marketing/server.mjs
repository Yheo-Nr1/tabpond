// Static server for the marketing harness: the repository at /, and CodexHost's installed app at
// /codexhost/ (harness logos only), and Office's Century Gothic at /fonts/. Nothing from CodexHost is copied into the repository.
// usage: node server.mjs [port]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CODEXHOST = '/Applications/codexhost.app/Contents/Resources/app/';
const FONTS = '/Applications/Microsoft Excel.app/Contents/Resources/DFonts/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf' };
const port = +(process.argv[2] || 4917);
http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const [base, rel] = path.startsWith('/chapp/') ? [CODEXHOST, path.slice(7)]
    : path.startsWith('/fonts/') ? [FONTS, path.slice(7)] : [ROOT, path.slice(1)];
  const file = normalize(join(base, rel));
  if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/design/marketing/mock.html`));
