const DB_NAME = 'chamas_braids_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'studio_state';
const STATE_KEY = 'config_v1';
const FALLBACK_KEY = 'chamas_braids_studio_fallback';

let inFlightLoadPromise = null;
let diskApiAvailable = true;

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function hasLegacyIndexedDb() {
  try {
    if (typeof indexedDB === 'undefined') return false;
    if (typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      return dbs.some((d) => d.name === DB_NAME);
    }
    return Boolean(localStorage.getItem(FALLBACK_KEY));
  } catch {
    return false;
  }
}

async function loadLocalStudioConfig() {
  try {
    const db = await openDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

async function saveLocalStudioConfig(config) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(config, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(config));
    } catch {
      // Storage unavailable
    }
  }
}

/**
 * Deletes the legacy browser IndexedDB database once disk storage is active
 * so no stale Base64 blobs remain in IndexedDB slowing down page loads.
 */
function purgeLegacyBrowserDb() {
  try {
    localStorage.removeItem(FALLBACK_KEY);
  } catch {
    // ignore
  }
  try {
    if (typeof indexedDB !== 'undefined') {
      indexedDB.deleteDatabase(DB_NAME);
    }
  } catch {
    // ignore
  }
}

/**
 * Loads studio configuration from the persistent server/disk API first.
 * Deduplicates concurrent calls (e.g., React StrictMode) and cleans up
 * any legacy IndexedDB database once synced to disk.
 */
export function loadStudioConfig() {
  if (inFlightLoadPromise) return inFlightLoadPromise;

  inFlightLoadPromise = (async () => {
    try {
      const res = await fetch('/api/studio-config', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        diskApiAvailable = true;
        const data = await res.json();
        if (data.exists && data.config) {
          purgeLegacyBrowserDb();
          return data.config;
        }

        // One-time migration if a legacy IndexedDB still exists
        if (await hasLegacyIndexedDb()) {
          const local = await loadLocalStudioConfig();
          if (local) {
            const migrated = await saveStudioConfig(local);
            purgeLegacyBrowserDb();
            return migrated || local;
          }
          purgeLegacyBrowserDb();
        }
        return null;
      }
    } catch {
      diskApiAvailable = false;
    }

    return loadLocalStudioConfig();
  })().finally(() => {
    inFlightLoadPromise = null;
  });

  return inFlightLoadPromise;
}

export async function saveStudioConfigToDb(config, { keepalive = false } = {}) {
  try {
    const res = await fetch('/api/studio-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config }),
      keepalive,
    });
    if (res.ok) {
      diskApiAvailable = true;
      const data = await res.json();
      return {
        ok: true,
        persistedToDb: true,
        config: (data && data.config) || config,
        dbPath: data?.dbPath || '',
      };
    }
    if (res.status === 404 || res.status === 405) {
      diskApiAvailable = false;
      await saveLocalStudioConfig(config);
      return {
        ok: true,
        persistedToDb: false,
        config,
      };
    }
    let errorMsg = `Database save failed (${res.status})`;
    try {
      const errData = await res.json();
      if (errData?.error) errorMsg = errData.error;
    } catch {
      // ignore non-json error
    }
    return {
      ok: false,
      persistedToDb: false,
      config,
      error: errorMsg,
    };
  } catch (err) {
    diskApiAvailable = false;
    await saveLocalStudioConfig(config);
    return {
      ok: false,
      persistedToDb: false,
      config,
      error: err?.message || 'Database server unreachable',
    };
  }
}

export async function saveStudioConfig(config, { keepalive = false } = {}) {
  const result = await saveStudioConfigToDb(config, { keepalive });
  return result.config;
}

export async function clearStudioConfig() {
  try {
    await fetch('/api/studio-config', { method: 'DELETE' });
  } catch {
    // ignore
  }
  purgeLegacyBrowserDb();
}

/**
 * Reads an uploaded image File and optimizes dimensions + compression
 * (prefers WebP when supported, preserving transparency for logos).
 */
export function readImageFileAsDataUrl(file, { maxDimension = 1200, preservePng = false } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const src = reader.result;
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetW = Math.round(width * scale);
        const targetH = Math.round(height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Prefer compact WebP (supports transparency and ~40% smaller than JPEG/PNG)
        const webp = canvas.toDataURL('image/webp', 0.84);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
          return;
        }

        const isPng = preservePng || file.type === 'image/png';
        const output = isPng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.84);
        resolve(output);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image file to the system's persistent images directory (`storage/images/`)
 * and returns its permanent `/storage/images/<filename>` URL.
 */
export async function uploadImageFile(
  file,
  { category = 'upload', maxDimension = 1200, preservePng = false } = {}
) {
  const dataUrl = await readImageFileAsDataUrl(file, { maxDimension, preservePng });
  try {
    const res = await fetch('/api/images', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        filename: file.name || '',
        category,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.url) {
        return {
          url: data.url,
          filename: data.filename,
          size: data.size,
          imagesDir: data.imagesDir,
          persistedToDisk: true,
        };
      }
    }
  } catch {
    // Fallback below if running as static bundle without Node server
  }

  return {
    url: dataUrl,
    filename: file.name || 'image',
    persistedToDisk: false,
  };
}

export async function listStoredImages() {
  const res = await fetch('/api/images', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not list system images directory');
  }
  return res.json();
}

export async function deleteStoredImage(filename) {
  const res = await fetch(`/api/images/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error('Could not delete image');
  }
  return res.json();
}

export async function getStorageInfo() {
  const res = await fetch('/api/storage-info', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Storage info unavailable');
  }
  return res.json();
}

export async function fetchBookings({ status, search, references } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.set('status', status);
  if (search && search.trim()) params.set('search', search.trim());
  if (Array.isArray(references) && references.length > 0) {
    params.set('references', references.join(','));
  }
  const qs = params.toString();
  const res = await fetch(`/api/bookings${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not load bookings from database');
  }
  const data = await res.json();
  return Array.isArray(data.bookings) ? data.bookings : [];
}

export async function createBooking(booking) {
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ booking }),
  });
  if (!res.ok) {
    throw new Error('Could not save booking to database');
  }
  const data = await res.json();
  return data.booking || booking;
}

export async function updateBooking(reference, patch) {
  const res = await fetch(`/api/bookings/${encodeURIComponent(reference)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    throw new Error('Could not update booking');
  }
  const data = await res.json();
  return data.booking;
}

export async function deleteBooking(reference) {
  const res = await fetch(`/api/bookings/${encodeURIComponent(reference)}`, {
    method: 'DELETE',
  });
  if (!res.ok && res.status !== 404) {
    throw new Error('Could not delete booking');
  }
  return true;
}
