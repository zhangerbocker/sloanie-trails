// dev.js — local server for the Sloanie Trail. No packages; Node 20 or later.
// Serves the game at /, runs /api/leaderboard (scores kept in memory unless Redis is configured),
// and answers 404 for files that stay private.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import leaderboard from './api/leaderboard.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const BLOCKED_DIRS = new Set(['api', 'test', 'docs', 'node_modules']);
const MAX_BODY = 4 * 1024; // bytes; a score is tiny
const BLOCKED_FILES = new Set(['dev.js', 'package.json', 'vercel.json', 'readme.md']);

function notFound(res) {
  res.statusCode = 404;
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.end('Not found');
}

function isForbidden(relative) {
  const segments = relative.split(/[\\/]+/).filter(Boolean);
  if (!segments.length) return false;
  if (segments.some((s) => s.startsWith('.'))) return true; // dotfiles
  if (BLOCKED_DIRS.has(segments[0].toLowerCase())) return true;
  return segments.length === 1 && BLOCKED_FILES.has(segments[0].toLowerCase());
}

// Gives the Vercel-style handler a parsed JSON body, like Vercel does.
function runApi(req, res, handler) {
  let body = '';
  let tooBig = false;
  req.on('data', (chunk) => { if ((body += chunk).length > MAX_BODY) tooBig = true; });
  req.on('end', () => {
    if (tooBig) { res.statusCode = 413; return res.end(); }
    try { req.body = body ? JSON.parse(body) : undefined; } catch { req.body = body; }
    Promise.resolve(handler(req, res)).catch(() => { if (!res.headersSent) { res.statusCode = 500; res.end(); } });
  });
}

const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/api/leaderboard') return runApi(req, res, leaderboard);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('allow', 'GET, HEAD');
    return res.end();
  }
  let pathname;
  try { pathname = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch (_) { return notFound(res); }
  if (pathname.includes('\0')) return notFound(res);
  if (pathname.endsWith('/')) pathname += 'index.html'; // folders serve their index.html, like Vercel

  const filePath = path.resolve(ROOT, '.' + pathname);
  const relative = path.relative(ROOT, filePath);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return notFound(res);
  if (isForbidden(relative)) return notFound(res);

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) { // a folder without the trailing slash
      res.statusCode = 308;
      res.setHeader('location', encodeURI(pathname + '/'));
      return res.end();
    }
    if (err || !stat.isFile()) return notFound(res);
    res.statusCode = 200;
    res.setHeader('content-type', TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
    res.setHeader('content-length', stat.size);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log(`The Sloanie Trail: http://localhost:${port}/`);
});
