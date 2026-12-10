import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDatabase, resolveDbPath } from './db.js';

const IMAGE_MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

const EXT_BY_MIME = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
};

const MAX_BODY_BYTES = 30 * 1024 * 1024; // 30 MB

export function resolveStoragePaths(projectRoot = process.cwd()) {
  const storageRoot = process.env.SALON_STORAGE_DIR
    ? path.resolve(process.env.SALON_STORAGE_DIR)
    : path.resolve(projectRoot, 'storage');
  const imagesDir = process.env.SALON_IMAGES_DIR
    ? path.resolve(process.env.SALON_IMAGES_DIR)
    : path.join(storageRoot, 'images');
  const configFile = path.join(storageRoot, 'studio-config.json');
  const dbPath = resolveDbPath(storageRoot);
  return { storageRoot, imagesDir, configFile, dbPath };
}

export function ensureStorageDirs(projectRoot = process.cwd()) {
  const paths = resolveStoragePaths(projectRoot);
  fs.mkdirSync(paths.storageRoot, { recursive: true });
  fs.mkdirSync(paths.imagesDir, { recursive: true });
  return paths;
}

function sanitizeSegment(str, fallback = 'image') {
  const cleaned = String(str || '')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function safeResolveImagePath(imagesDir, rawName) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawName);
  } catch {
    return null;
  }
  if (!decoded || decoded.includes('/') || decoded.includes('\\') || decoded.includes('\0')) {
    return null;
  }
  const base = path.basename(decoded);
  if (base !== decoded || base === '.' || base === '..') {
    return null;
  }
  const fullPath = path.resolve(imagesDir, base);
  const expectedPrefix = path.resolve(imagesDir) + path.sep;
  if (!fullPath.startsWith(expectedPrefix)) {
    return null;
  }
  return { filename: base, fullPath };
}

function saveDataUrlToDisk(imagesDir, dataUrl, { category = 'upload', originalName = '' } = {}) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Invalid image data URL');
  }
  const mime = match[1].toLowerCase();
  const ext = EXT_BY_MIME[mime];
  if (!ext) {
    throw new Error(`Unsupported image type: ${mime}`);
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) {
    throw new Error('Empty image payload');
  }

  const catPart = sanitizeSegment(category, 'img');
  const namePart = originalName ? `-${sanitizeSegment(originalName, '')}` : '';
  const stamp = Date.now();
  const rand = crypto.randomBytes(3).toString('hex');
  const filename = `${catPart}${namePart}-${stamp}-${rand}${ext}`;
  const fullPath = path.join(imagesDir, filename);

  fs.mkdirSync(imagesDir, { recursive: true });
  fs.writeFileSync(fullPath, buffer);

  return {
    filename,
    url: `/storage/images/${encodeURIComponent(filename)}`,
    size: buffer.length,
    path: fullPath,
  };
}

function extractEmbeddedDataUrls(value, imagesDir, hint = 'media') {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) {
      try {
        const saved = saveDataUrlToDisk(imagesDir, value, { category: hint });
        return saved.url;
      } catch {
        return value;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => extractEmbeddedDataUrls(item, imagesDir, hint));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const nextHint =
        k === 'logoUrl'
          ? 'logo'
          : k === 'studioImage'
          ? 'studio'
          : k === 'carouselSlides'
          ? 'slide'
          : k === 'lookbookItems'
          ? 'lookbook'
          : k === 'services'
          ? 'service'
          : hint;
      out[k] = extractEmbeddedDataUrls(v, imagesDir, nextHint);
    }
    return out;
  }
  return value;
}

function listImages(imagesDir) {
  fs.mkdirSync(imagesDir, { recursive: true });
  const entries = fs.readdirSync(imagesDir, { withFileTypes: true });
  const items = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_MIME_BY_EXT[ext]) continue;
    const fullPath = path.join(imagesDir, entry.name);
    try {
      const stat = fs.statSync(fullPath);
      items.push({
        filename: entry.name,
        url: `/storage/images/${encodeURIComponent(entry.name)}`,
        size: stat.size,
        modifiedAt: stat.mtime.toISOString(),
      });
    } catch {
      // Skip unreadable entries
    }
  }
  items.sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime());
  return items;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(payload);
}

export function createStorageMiddleware(projectRoot = process.cwd()) {
  const { storageRoot, imagesDir, configFile, dbPath } = ensureStorageDirs(projectRoot);
  const db = getDatabase(storageRoot, configFile);

  return async function storageMiddleware(req, res, next) {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // 1. Serve persisted image files from disk: GET /storage/images/<filename>
    if (pathname.startsWith('/storage/images/')) {
      if (method !== 'GET' && method !== 'HEAD') {
        res.statusCode = 405;
        res.end('Method Not Allowed');
        return;
      }
      const rawName = pathname.slice('/storage/images/'.length);
      const resolved = safeResolveImagePath(imagesDir, rawName);
      if (!resolved) {
        res.statusCode = 400;
        res.end('Invalid image path');
        return;
      }
      const ext = path.extname(resolved.filename).toLowerCase();
      const mime = IMAGE_MIME_BY_EXT[ext];
      if (!mime || !fs.existsSync(resolved.fullPath)) {
        res.statusCode = 404;
        res.end('Image not found');
        return;
      }
      try {
        const stat = fs.statSync(resolved.fullPath);
        const etag = `"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
        if (req.headers['if-none-match'] === etag) {
          res.statusCode = 304;
          res.end();
          return;
        }
        // Uploaded filenames include a unique timestamp+random suffix, so they can be cached long-term
        const isImmutableUpload = /-\d{10,}-[a-f0-9]{6}\.[a-z0-9]+$/i.test(resolved.filename);
        res.statusCode = 200;
        res.setHeader('Content-Type', mime);
        res.setHeader('Content-Length', stat.size);
        res.setHeader('ETag', etag);
        res.setHeader('Last-Modified', stat.mtime.toUTCString());
        res.setHeader(
          'Cache-Control',
          isImmutableUpload ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'
        );
        if (method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(resolved.fullPath).pipe(res);
      } catch {
        res.statusCode = 500;
        res.end('Failed to read image');
      }
      return;
    }

    // 2. Storage & Database metadata: GET /api/storage-info
    if (pathname === '/api/storage-info' && method === 'GET') {
      const images = listImages(imagesDir);
      const database = db.getStats();
      sendJson(res, 200, {
        storageDir: storageRoot,
        imagesDir,
        configFile,
        dbPath,
        database,
        imageCount: images.length,
      });
      return;
    }

    // 3. List or upload images: GET / POST /api/images
    if (pathname === '/api/images') {
      if (method === 'GET') {
        const images = listImages(imagesDir);
        sendJson(res, 200, { imagesDir, images });
        return;
      }
      if (method === 'POST') {
        try {
          const body = await readJsonBody(req);
          if (!body || typeof body.dataUrl !== 'string') {
            sendJson(res, 400, { error: 'Missing image dataUrl' });
            return;
          }
          const saved = saveDataUrlToDisk(imagesDir, body.dataUrl, {
            category: body.category || 'upload',
            originalName: body.filename || '',
          });
          sendJson(res, 201, { ...saved, imagesDir });
        } catch (err) {
          sendJson(res, 400, { error: err.message || 'Image upload failed' });
        }
        return;
      }
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    // 4. Delete an image from the system directory: DELETE /api/images/<filename>
    if (pathname.startsWith('/api/images/')) {
      if (method !== 'DELETE') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return;
      }
      const rawName = pathname.slice('/api/images/'.length);
      const resolved = safeResolveImagePath(imagesDir, rawName);
      if (!resolved) {
        sendJson(res, 400, { error: 'Invalid filename' });
        return;
      }
      if (!fs.existsSync(resolved.fullPath)) {
        sendJson(res, 404, { error: 'Image not found' });
        return;
      }
      try {
        fs.unlinkSync(resolved.fullPath);
        sendJson(res, 200, { deleted: true, filename: resolved.filename });
      } catch {
        sendJson(res, 500, { error: 'Could not delete image' });
      }
      return;
    }

    // 5. Persistent Studio Config in SQLite: GET / PUT / POST / DELETE /api/studio-config
    if (pathname === '/api/studio-config') {
      if (method === 'GET') {
        try {
          const config = db.getStudioConfig();
          sendJson(res, 200, { exists: Boolean(config), config, imagesDir, dbPath });
        } catch {
          sendJson(res, 500, { error: 'Could not read studio config from database' });
        }
        return;
      }

      if (method === 'PUT' || method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const incoming = body && body.config ? body.config : body;
          if (!incoming || typeof incoming !== 'object') {
            sendJson(res, 400, { error: 'Invalid studio config payload' });
            return;
          }
          // Safety net: convert any embedded base64 images into real files in storage/images/
          const normalized = extractEmbeddedDataUrls(incoming, imagesDir);
          const saved = db.saveStudioConfig(normalized);
          sendJson(res, 200, { saved: true, config: saved, imagesDir, dbPath });
        } catch (err) {
          sendJson(res, 400, { error: err.message || 'Could not save studio config' });
        }
        return;
      }

      if (method === 'DELETE') {
        try {
          db.clearStudioConfig();
          sendJson(res, 200, { cleared: true, imagesDir, dbPath });
        } catch {
          sendJson(res, 500, { error: 'Could not clear studio config' });
        }
        return;
      }

      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    // 6. Bookings collection in SQLite: GET / POST /api/bookings
    if (pathname === '/api/bookings') {
      if (method === 'GET') {
        try {
          const status = urlObj.searchParams.get('status') || undefined;
          const search = urlObj.searchParams.get('search') || undefined;
          const refsParam = urlObj.searchParams.get('references');
          const references = refsParam
            ? refsParam
                .split(',')
                .map((r) => r.trim())
                .filter(Boolean)
            : undefined;
          const bookings = db.listBookings({ status, search, references });
          sendJson(res, 200, { bookings, total: bookings.length });
        } catch (err) {
          sendJson(res, 500, { error: err.message || 'Could not fetch bookings' });
        }
        return;
      }

      if (method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const incoming = body && body.booking ? body.booking : body;
          if (!incoming || typeof incoming !== 'object' || !incoming.clientName) {
            sendJson(res, 400, { error: 'Invalid booking payload' });
            return;
          }
          const booking = db.createBooking(incoming);
          sendJson(res, 201, { booking });
        } catch (err) {
          sendJson(res, 400, { error: err.message || 'Could not create booking' });
        }
        return;
      }

      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    // 7. Single booking operations: GET / PATCH / DELETE /api/bookings/<reference>
    if (pathname.startsWith('/api/bookings/')) {
      const rawRef = pathname.slice('/api/bookings/'.length);
      let reference;
      try {
        reference = decodeURIComponent(rawRef).trim();
      } catch {
        sendJson(res, 400, { error: 'Invalid booking reference' });
        return;
      }
      if (!reference) {
        sendJson(res, 400, { error: 'Missing booking reference' });
        return;
      }

      if (method === 'GET') {
        const booking = db.getBooking(reference);
        if (!booking) {
          sendJson(res, 404, { error: 'Booking not found' });
          return;
        }
        sendJson(res, 200, { booking });
        return;
      }

      if (method === 'PATCH' || method === 'PUT') {
        try {
          const body = await readJsonBody(req);
          const updated = db.updateBooking(reference, body || {});
          if (!updated) {
            sendJson(res, 404, { error: 'Booking not found' });
            return;
          }
          sendJson(res, 200, { booking: updated });
        } catch (err) {
          sendJson(res, 400, { error: err.message || 'Could not update booking' });
        }
        return;
      }

      if (method === 'DELETE') {
        try {
          const deleted = db.deleteBooking(reference);
          if (!deleted) {
            sendJson(res, 404, { error: 'Booking not found' });
            return;
          }
          sendJson(res, 200, { deleted: true, reference });
        } catch {
          sendJson(res, 500, { error: 'Could not delete booking' });
        }
        return;
      }

      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    if (typeof next === 'function') {
      next();
    } else {
      res.statusCode = 404;
      res.end('Not Found');
    }
  };
}
