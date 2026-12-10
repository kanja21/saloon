import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createStorageMiddleware, ensureStorageDirs } from './storageMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);

const { imagesDir, dbPath } = ensureStorageDirs(PROJECT_ROOT);
const storageMiddleware = createStorageMiddleware(PROJECT_ROOT);

function serveStaticDist(req, res) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  let pathname;
  try {
    pathname = decodeURIComponent(urlObj.pathname);
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  const normalized = pathname === '/' ? '/index.html' : pathname;
  const candidate = path.resolve(DIST_DIR, '.' + normalized);
  const distPrefix = path.resolve(DIST_DIR) + path.sep;

  let filePath = null;
  if (candidate.startsWith(distPrefix) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    filePath = candidate;
  } else {
    const indexHtml = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexHtml)) {
      filePath = indexHtml;
    }
  }

  if (!filePath) {
    res.statusCode = 404;
    res.end('Build not found. Run "npm run build" first.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const stat = fs.statSync(filePath);
  const etag = `"${stat.size}-${Math.floor(stat.mtimeMs)}"`;

  if (req.headers['if-none-match'] === etag) {
    res.statusCode = 304;
    res.end();
    return;
  }

  const isHashedAsset = pathname.startsWith('/assets/');
  const isImage = pathname.startsWith('/images/') || ext === '.png' || ext === '.jpg' || ext === '.webp' || ext === '.svg';
  const cacheControl = isHashedAsset
    ? 'public, max-age=31536000, immutable'
    : isImage
    ? 'public, max-age=86400'
    : 'no-cache';

  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', cacheControl);

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const stream = fs.createReadStream(filePath);

  if (COMPRESSIBLE_EXTS.has(ext) && acceptEncoding.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    stream.pipe(zlib.createGzip({ level: 6 })).pipe(res);
  } else {
    res.setHeader('Content-Length', stat.size);
    stream.pipe(res);
  }
}

const server = http.createServer((req, res) => {
  storageMiddleware(req, res, () => serveStaticDist(req, res));
});

server.listen(PORT, HOST, () => {
  console.log(`Chama's Braids Salon server running at http://localhost:${PORT}`);
  console.log(`Persistent images directory: ${imagesDir}`);
  console.log(`SQLite database file:        ${dbPath}`);
});
