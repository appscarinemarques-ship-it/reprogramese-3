// Staging-only same-origin gateway (mirrors deploy/nginx.conf). Not used in production.
// Serves ONLY frontend/build, rewrites the 37 private weekly paths to the backend,
// proxies /api, /health, /ready, and gates the shell behind a staging password.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BUILD = path.join(root, 'build');
const PORT = Number(process.env.PORT || 3000);
const UPSTREAM = { host: '127.0.0.1', port: 8001 };
const cfgFile = path.join(root, '.env.staging-gateway');
const cfg = Object.fromEntries((fs.existsSync(cfgFile) ? fs.readFileSync(cfgFile, 'utf8') : '')
  .split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && l.includes('='))
  .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]));
const GATE_ENABLED = (cfg.STAGING_GATE_ENABLED || 'true') !== 'false';
const PASSWORD = cfg.STAGING_ACCESS_PASSWORD || '';
const SECRET = cfg.STAGING_COOKIE_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN = crypto.createHmac('sha256', SECRET).update('rp-staging-ok').digest('hex');
const GATE = 'rp_staging';
const WEEKLY = /^\/semana-(?:[1-9]|1[0-2])-[a-z0-9-]+\.(?:html|js|css)$/;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm', '.map': 'application/json' };
const BASE_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' };

const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, v.join('=')]));
const authed = req => {
  const v = cookies(req)[GATE] || '';
  return v.length === TOKEN.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(TOKEN));
};
const gatePage = (msg = '') => `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Staging restrito</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#f6f1f4"><form method="post" action="/__staging/login" style="background:#fff;padding:28px;border-radius:12px;box-shadow:0 4px 20px #0001;max-width:320px;width:90%"><h1 style="font-size:18px;margin:0 0 8px">ReprogrAme-se — staging restrito</h1><p style="font-size:13px;color:#555">Ambiente de homologação com dados fictícios.</p>${msg ? `<p style="color:#b00020;font-size:13px">${msg}</p>` : ''}<input data-testid="staging-password-input" type="password" name="password" placeholder="Senha do staging" required style="width:100%;padding:10px;box-sizing:border-box;margin:8px 0"><button data-testid="staging-login-button" style="width:100%;padding:10px">Entrar</button></form></body></html>`;

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...BASE_HEADERS, ...headers });
  res.end(body);
}

function proxy(req, res, targetPath) {
  const up = http.request({ ...UPSTREAM, method: req.method, path: targetPath, headers: { ...req.headers, 'x-forwarded-proto': 'https' } }, r => {
    res.writeHead(r.statusCode || 502, r.headers);
    r.pipe(res);
  });
  up.on('error', () => send(res, 502, 'Backend indisponível', { 'Content-Type': 'text/plain; charset=utf-8' }));
  req.pipe(up);
}

function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return send(res, 400, 'Bad request'); }
  let file = path.normalize(path.join(BUILD, rel));
  if (!file.startsWith(BUILD)) return send(res, 404, 'Not found');
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  const isFile = fs.existsSync(file) && fs.statSync(file).isFile();
  const ext = path.extname(rel).toLowerCase();
  // try_files $uri /index.html — but never fall back for asset-looking misses under /static.
  if (!isFile && rel.startsWith('/static/')) return send(res, 404, 'Not found');
  if (!isFile) file = path.join(BUILD, 'index.html');
  const name = path.basename(file);
  const noCache = name === 'index.html' || name === 'service-worker.js' || name === 'sw.js' || name.endsWith('.webmanifest') || name === 'manifest.json' || name === 'release.json';
  const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': noCache ? 'no-cache' : (rel.startsWith('/static/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600') };
  if (req.method === 'HEAD') return send(res, 200, '', headers);
  const stream = fs.createReadStream(file);
  stream.on('error', () => { if (!res.headersSent) send(res, 503, 'Atualizando, tente novamente em instantes.', { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); else res.destroy(); });
  stream.on('open', () => { res.writeHead(200, { ...BASE_HEADERS, ...headers }); stream.pipe(res); });
  void ext;
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (p === '/health' || p === '/ready' || p.startsWith('/api/')) return proxy(req, res, req.url);
  // Download temporário dos pacotes de exportação (somente staging; token em .env.staging-gateway).
  const exportToken = cfg.EXPORT_DOWNLOAD_TOKEN || '';
  const ex = p.match(/^\/__export\/([A-Za-z0-9_-]+)\/(ReprogrAme-se_(?:DEV|ACERVO)\.zip)$/);
  if (ex && exportToken.length >= 24 && ex[1] === exportToken) {
    const file = '/root/exports/' + ex[2];
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': fs.statSync(file).size, 'Content-Disposition': `attachment; filename="${ex[2]}"`, 'Cache-Control': 'no-store' });
    return fs.createReadStream(file).pipe(res);
  }
  if (p === '/__staging/login' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const pw = new URLSearchParams(body).get('password') || '';
      const ok = PASSWORD && pw.length === PASSWORD.length && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(PASSWORD));
      if (!ok) return send(res, 401, gatePage('Senha incorreta.'), { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      send(res, 303, '', { Location: '/', 'Set-Cookie': `${GATE}=${TOKEN}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax`, 'Cache-Control': 'no-store' });
    });
    return;
  }
  if (GATE_ENABLED && (!PASSWORD || !authed(req))) return send(res, 200, gatePage(PASSWORD ? '' : 'Gateway sem senha configurada.'), { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  if (WEEKLY.test(p)) return proxy(req, res, '/api/content/weekly' + p + url.search);
  if (/\.(?:pdf|mp3)$/i.test(p) || p.split('/').some(s => s.startsWith('.'))) return send(res, 404, 'Not found');
  serveStatic(req, res, p);
}).listen(PORT, '0.0.0.0', () => console.log(`staging gateway on :${PORT} serving ${BUILD}`));

// Nunca derrubar o staging por um erro isolado de requisição.
process.on('uncaughtException', err => console.error('gateway error:', err?.message || err));

// Após reinício do ambiente a pasta build/ pode não existir (não é versionada): gera automaticamente; até lá responde 503.
import { spawn as spawnBuild } from 'node:child_process';
if (!fs.existsSync(new URL('../build/index.html', import.meta.url))) {
  console.log('build/ ausente: executando npm run build');
  const child = spawnBuild('npm', ['run', 'build'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'inherit' });
  child.on('exit', code => console.log('build automático terminou com código', code));
}
