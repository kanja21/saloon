import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbCache = new Map();

export function resolveDbPath(storageRoot) {
  return process.env.SALON_DB_PATH
    ? path.resolve(process.env.SALON_DB_PATH)
    : path.join(storageRoot, 'salon.db');
}

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS studio_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      tagline TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      base_price REAL NOT NULL DEFAULT 0,
      duration TEXT NOT NULL DEFAULT '',
      hair_included INTEGER NOT NULL DEFAULT 0,
      is_nail_service INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      supports_length INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS length_options (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      price_delta REAL NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS add_ons (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS carousel_slides (
      id TEXT PRIMARY KEY,
      number TEXT NOT NULL DEFAULT '',
      short_label TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      subtitle TEXT NOT NULL DEFAULT '',
      price_amount REAL NOT NULL DEFAULT 0,
      service_id TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      alt TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lookbook_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      shade TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS policies (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      last_service TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sent_notifications (
      id TEXT PRIMARY KEY,
      sent_at TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      recipient_count INTEGER NOT NULL DEFAULT 0,
      recipients_preview TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS bookings (
      reference TEXT PRIMARY KEY,
      service_id TEXT NOT NULL DEFAULT '',
      service_name TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      length TEXT NOT NULL DEFAULT 'Standard',
      add_ons TEXT NOT NULL DEFAULT '[]',
      date_iso TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      time_slot TEXT NOT NULL DEFAULT '',
      hair_shade TEXT NOT NULL DEFAULT 'N/A',
      nail_shade TEXT NOT NULL DEFAULT 'N/A',
      client_name TEXT NOT NULL DEFAULT '',
      client_phone TEXT NOT NULL DEFAULT '',
      client_email TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      promo_code TEXT NOT NULL DEFAULT '',
      discount_percent REAL NOT NULL DEFAULT 0,
      total_price REAL NOT NULL DEFAULT 0,
      deposit_due REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(client_phone);
    CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
  `);
}

function runTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}

function saveConfigToDb(db, config) {
  const now = new Date().toISOString();

  runTransaction(db, () => {
    const upsertSetting = db.prepare(`
      INSERT INTO studio_settings (key, value, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = excluded.updated_at
    `);

    const settingKeys = [
      'brand',
      'currency',
      'bookingDeposit',
      'promo',
      'policyNote',
      'adminAccount',
    ];
    for (const key of settingKeys) {
      if (config[key] !== undefined) {
        upsertSetting.run(key, JSON.stringify(config[key]), now);
      }
    }

    if (Array.isArray(config.services)) {
      db.exec('DELETE FROM services');
      const stmt = db.prepare(`
        INSERT INTO services (
          id, name, category, tagline, description, base_price, duration,
          hair_included, is_nail_service, badge, supports_length, image, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      config.services.forEach((s, idx) => {
        stmt.run(
          String(s.id || `svc-${idx + 1}`),
          String(s.name || ''),
          String(s.category || ''),
          String(s.tagline || ''),
          String(s.description || ''),
          Number(s.basePrice || 0),
          String(s.duration || ''),
          s.hairIncluded ? 1 : 0,
          s.isNailService ? 1 : 0,
          s.badge == null ? null : String(s.badge),
          s.supportsLength ? 1 : 0,
          String(s.image || ''),
          idx
        );
      });
    }

    if (Array.isArray(config.lengthOptions)) {
      db.exec('DELETE FROM length_options');
      const stmt = db.prepare(`
        INSERT INTO length_options (id, label, price_delta, note, sort_order)
        VALUES (?, ?, ?, ?, ?)
      `);
      config.lengthOptions.forEach((l, idx) => {
        stmt.run(
          String(l.id || `len-${idx + 1}`),
          String(l.label || ''),
          Number(l.priceDelta || 0),
          String(l.note || ''),
          idx
        );
      });
    }

    if (Array.isArray(config.addOns)) {
      db.exec('DELETE FROM add_ons');
      const stmt = db.prepare(`
        INSERT INTO add_ons (id, label, price, note, sort_order)
        VALUES (?, ?, ?, ?, ?)
      `);
      config.addOns.forEach((a, idx) => {
        stmt.run(
          String(a.id || `addon-${idx + 1}`),
          String(a.label || ''),
          Number(a.price || 0),
          String(a.note || ''),
          idx
        );
      });
    }

    if (Array.isArray(config.carouselSlides)) {
      db.exec('DELETE FROM carousel_slides');
      const stmt = db.prepare(`
        INSERT INTO carousel_slides (
          id, number, short_label, category, title, subtitle,
          price_amount, service_id, image, alt, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      config.carouselSlides.forEach((slide, idx) => {
        stmt.run(
          String(slide.id || `slide-${idx + 1}`),
          String(slide.number || String(idx + 1).padStart(2, '0')),
          String(slide.shortLabel || ''),
          String(slide.category || ''),
          String(slide.title || ''),
          String(slide.subtitle || ''),
          Number(slide.priceAmount || 0),
          String(slide.serviceId || ''),
          String(slide.image || ''),
          String(slide.alt || ''),
          idx
        );
      });
    }

    if (Array.isArray(config.lookbookItems)) {
      db.exec('DELETE FROM lookbook_items');
      const stmt = db.prepare(`
        INSERT INTO lookbook_items (
          id, title, category, image, shade, duration, caption, featured, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      config.lookbookItems.forEach((item, idx) => {
        stmt.run(
          String(item.id || `lb-${idx + 1}`),
          String(item.title || ''),
          String(item.category || ''),
          String(item.image || ''),
          String(item.shade || ''),
          String(item.duration || ''),
          String(item.caption || ''),
          item.featured ? 1 : 0,
          idx
        );
      });
    }

    if (Array.isArray(config.policies)) {
      db.exec('DELETE FROM policies');
      const stmt = db.prepare(`
        INSERT INTO policies (id, question, answer, sort_order)
        VALUES (?, ?, ?, ?)
      `);
      config.policies.forEach((p, idx) => {
        stmt.run(
          String(p.id || `pol-${idx + 1}`),
          String(p.question || ''),
          String(p.answer || ''),
          idx
        );
      });
    }

    if (Array.isArray(config.clients)) {
      db.exec('DELETE FROM clients');
      const stmt = db.prepare(`
        INSERT INTO clients (id, name, email, phone, last_service, sort_order, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      config.clients.forEach((c, idx) => {
        stmt.run(
          String(c.id || `cli-${Date.now()}-${idx}`),
          String(c.name || ''),
          String(c.email || ''),
          String(c.phone || ''),
          String(c.lastService || ''),
          idx,
          String(c.createdAt || now)
        );
      });
    }

    if (Array.isArray(config.sentNotifications)) {
      db.exec('DELETE FROM sent_notifications');
      const stmt = db.prepare(`
        INSERT INTO sent_notifications (id, sent_at, subject, recipient_count, recipients_preview)
        VALUES (?, ?, ?, ?, ?)
      `);
      config.sentNotifications.forEach((n, idx) => {
        stmt.run(
          String(n.id || `notif-${Date.now()}-${idx}`),
          String(n.sentAt || now),
          String(n.subject || ''),
          Number(n.recipientCount || 0),
          String(n.recipientsPreview || '')
        );
      });
    }
  });
}

function loadConfigFromDb(db) {
  const settingRows = db.prepare('SELECT key, value FROM studio_settings').all();
  if (settingRows.length === 0) {
    return null;
  }

  const config = {};
  for (const row of settingRows) {
    try {
      config[row.key] = JSON.parse(row.value);
    } catch {
      // ignore malformed setting
    }
  }

  const serviceRows = db.prepare('SELECT * FROM services ORDER BY sort_order ASC').all();
  if (serviceRows.length > 0) {
    config.services = serviceRows.map((r) => {
      const item = {
        id: r.id,
        name: r.name,
        category: r.category,
        tagline: r.tagline,
        description: r.description,
        basePrice: r.base_price,
        duration: r.duration,
        hairIncluded: Boolean(r.hair_included),
        badge: r.badge,
        supportsLength: Boolean(r.supports_length),
        image: r.image,
      };
      if (r.is_nail_service) {
        item.isNailService = true;
      }
      return item;
    });
  }

  const lengthRows = db.prepare('SELECT * FROM length_options ORDER BY sort_order ASC').all();
  if (lengthRows.length > 0) {
    config.lengthOptions = lengthRows.map((r) => ({
      id: r.id,
      label: r.label,
      priceDelta: r.price_delta,
      note: r.note,
    }));
  }

  const addOnRows = db.prepare('SELECT * FROM add_ons ORDER BY sort_order ASC').all();
  if (addOnRows.length > 0) {
    config.addOns = addOnRows.map((r) => ({
      id: r.id,
      label: r.label,
      price: r.price,
      note: r.note,
    }));
  }

  const slideRows = db.prepare('SELECT * FROM carousel_slides ORDER BY sort_order ASC').all();
  if (slideRows.length > 0) {
    config.carouselSlides = slideRows.map((r) => ({
      id: r.id,
      number: r.number,
      shortLabel: r.short_label,
      category: r.category,
      title: r.title,
      subtitle: r.subtitle,
      priceAmount: r.price_amount,
      serviceId: r.service_id,
      image: r.image,
      alt: r.alt,
    }));
  }

  const lookbookRows = db.prepare('SELECT * FROM lookbook_items ORDER BY sort_order ASC').all();
  if (lookbookRows.length > 0) {
    config.lookbookItems = lookbookRows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      image: r.image,
      shade: r.shade,
      duration: r.duration,
      caption: r.caption,
      featured: Boolean(r.featured),
    }));
  }

  const policyRows = db.prepare('SELECT * FROM policies ORDER BY sort_order ASC').all();
  if (policyRows.length > 0) {
    config.policies = policyRows.map((r) => ({
      id: r.id,
      question: r.question,
      answer: r.answer,
    }));
  }

  const clientRows = db.prepare('SELECT * FROM clients ORDER BY sort_order ASC, created_at DESC').all();
  config.clients = clientRows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    lastService: r.last_service,
  }));

  const notifRows = db
    .prepare('SELECT * FROM sent_notifications ORDER BY sent_at DESC LIMIT 50')
    .all();
  config.sentNotifications = notifRows.map((r) => ({
    id: r.id,
    sentAt: r.sent_at,
    subject: r.subject,
    recipientCount: r.recipient_count,
    recipientsPreview: r.recipients_preview,
  }));

  return config;
}

function clearConfigInDb(db) {
  runTransaction(db, () => {
    db.exec(`
      DELETE FROM studio_settings;
      DELETE FROM services;
      DELETE FROM length_options;
      DELETE FROM add_ons;
      DELETE FROM carousel_slides;
      DELETE FROM lookbook_items;
      DELETE FROM policies;
      DELETE FROM clients;
      DELETE FROM sent_notifications;
    `);
  });
}

function mapBookingRow(row) {
  let addOns = [];
  try {
    const parsed = JSON.parse(row.add_ons || '[]');
    if (Array.isArray(parsed)) addOns = parsed;
  } catch {
    addOns = [];
  }
  return {
    reference: row.reference,
    serviceId: row.service_id,
    serviceName: row.service_name,
    category: row.category,
    length: row.length,
    addOns,
    dateIso: row.date_iso,
    dateLabel: row.date_label,
    timeSlot: row.time_slot,
    hairShade: row.hair_shade,
    nailShade: row.nail_shade,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    clientEmail: row.client_email,
    notes: row.notes,
    promoCode: row.promo_code,
    discountPercent: row.discount_percent,
    totalPrice: row.total_price,
    depositDue: row.deposit_due,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const VALID_BOOKING_STATUSES = new Set(['pending', 'confirmed', 'completed', 'cancelled']);

function upsertClientFromBooking(db, booking) {
  const cleanEmail = String(booking.clientEmail || '').trim().toLowerCase();
  const cleanPhone = String(booking.clientPhone || '').trim();
  const cleanName = String(booking.clientName || '').trim();
  if (!cleanEmail && !cleanPhone) return;

  const normalizedDigits = cleanPhone.replace(/[^\d]/g, '');
  const existingClients = db.prepare('SELECT id, name, email, phone, last_service FROM clients').all();
  const match = existingClients.find((c) => {
    const cEmail = String(c.email || '').toLowerCase();
    const cDigits = String(c.phone || '').replace(/[^\d]/g, '');
    return (cleanEmail && cEmail === cleanEmail) || (normalizedDigits && cDigits === normalizedDigits);
  });

  if (match) {
    db.prepare(`
      UPDATE clients
      SET name = ?, email = ?, phone = ?, last_service = ?
      WHERE id = ?
    `).run(
      cleanName || match.name,
      cleanEmail || match.email,
      cleanPhone || match.phone,
      booking.serviceName || match.last_service,
      match.id
    );
  } else {
    db.prepare('UPDATE clients SET sort_order = sort_order + 1').run();
    db.prepare(`
      INSERT INTO clients (id, name, email, phone, last_service, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(
      `cli-${Date.now()}`,
      cleanName || 'Salon Client',
      cleanEmail,
      cleanPhone,
      booking.serviceName || 'New Client',
      new Date().toISOString()
    );
  }
}

export function getDatabase(storageRoot, legacyConfigFile) {
  const dbPath = resolveDbPath(storageRoot);
  if (dbCache.has(dbPath)) {
    return dbCache.get(dbPath);
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  initSchema(db);

  // Automatic one-time migration from legacy storage/studio-config.json if DB has no settings yet
  const existingSettings = db.prepare('SELECT COUNT(*) AS cnt FROM studio_settings').get();
  if (existingSettings.cnt === 0 && legacyConfigFile && fs.existsSync(legacyConfigFile)) {
    try {
      const raw = fs.readFileSync(legacyConfigFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        saveConfigToDb(db, parsed);
      }
    } catch {
      // If legacy JSON is invalid, start fresh without crashing
    }
  }

  const api = {
    dbPath,

    getStudioConfig() {
      return loadConfigFromDb(db);
    },

    saveStudioConfig(config) {
      saveConfigToDb(db, config);
      return loadConfigFromDb(db) || config;
    },

    clearStudioConfig() {
      clearConfigInDb(db);
    },

    listBookings({ status, search, references } = {}) {
      const clauses = [];
      const params = [];

      if (status && status !== 'all' && VALID_BOOKING_STATUSES.has(status)) {
        clauses.push('status = ?');
        params.push(status);
      }

      if (Array.isArray(references) && references.length > 0) {
        const placeholders = references.map(() => '?').join(', ');
        clauses.push(`reference IN (${placeholders})`);
        params.push(...references);
      }

      if (search && search.trim()) {
        const like = `%${search.trim().toLowerCase()}%`;
        clauses.push(
          '(LOWER(reference) LIKE ? OR LOWER(client_name) LIKE ? OR LOWER(client_phone) LIKE ? OR LOWER(service_name) LIKE ?)'
        );
        params.push(like, like, like, like);
      }

      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(`SELECT * FROM bookings ${where} ORDER BY created_at DESC`)
        .all(...params);
      return rows.map(mapBookingRow);
    },

    getBooking(reference) {
      const row = db.prepare('SELECT * FROM bookings WHERE reference = ?').get(String(reference));
      return row ? mapBookingRow(row) : null;
    },

    createBooking(record) {
      const now = new Date().toISOString();
      const reference = String(
        record.reference || `CB-${Math.floor(1000 + Math.random() * 9000)}`
      ).trim();
      const status = VALID_BOOKING_STATUSES.has(record.status) ? record.status : 'pending';
      const addOnsJson = JSON.stringify(Array.isArray(record.addOns) ? record.addOns : []);

      runTransaction(db, () => {
        db.prepare(`
          INSERT INTO bookings (
            reference, service_id, service_name, category, length, add_ons,
            date_iso, date_label, time_slot, hair_shade, nail_shade,
            client_name, client_phone, client_email, notes,
            promo_code, discount_percent, total_price, deposit_due,
            status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(reference) DO UPDATE SET
            service_id = excluded.service_id,
            service_name = excluded.service_name,
            category = excluded.category,
            length = excluded.length,
            add_ons = excluded.add_ons,
            date_iso = excluded.date_iso,
            date_label = excluded.date_label,
            time_slot = excluded.time_slot,
            hair_shade = excluded.hair_shade,
            nail_shade = excluded.nail_shade,
            client_name = excluded.client_name,
            client_phone = excluded.client_phone,
            client_email = excluded.client_email,
            notes = excluded.notes,
            promo_code = excluded.promo_code,
            discount_percent = excluded.discount_percent,
            total_price = excluded.total_price,
            deposit_due = excluded.deposit_due,
            status = excluded.status,
            updated_at = excluded.updated_at
        `).run(
          reference,
          String(record.serviceId || ''),
          String(record.serviceName || ''),
          String(record.category || ''),
          String(record.length || 'Standard'),
          addOnsJson,
          String(record.dateIso || ''),
          String(record.dateLabel || ''),
          String(record.timeSlot || ''),
          String(record.hairShade || 'N/A'),
          String(record.nailShade || 'N/A'),
          String(record.clientName || ''),
          String(record.clientPhone || ''),
          String(record.clientEmail || ''),
          String(record.notes || ''),
          String(record.promoCode || ''),
          Number(record.discountPercent || 0),
          Number(record.totalPrice || 0),
          Number(record.depositDue || 0),
          status,
          String(record.createdAt || now),
          now
        );

        upsertClientFromBooking(db, record);
      });

      return this.getBooking(reference);
    },

    updateBooking(reference, patch) {
      const existing = this.getBooking(reference);
      if (!existing) return null;

      const nextStatus =
        patch.status && VALID_BOOKING_STATUSES.has(patch.status) ? patch.status : existing.status;
      const nextNotes = patch.notes !== undefined ? String(patch.notes) : existing.notes;
      const now = new Date().toISOString();

      db.prepare(`
        UPDATE bookings
        SET status = ?, notes = ?, updated_at = ?
        WHERE reference = ?
      `).run(nextStatus, nextNotes, now, existing.reference);

      return this.getBooking(existing.reference);
    },

    deleteBooking(reference) {
      const result = db.prepare('DELETE FROM bookings WHERE reference = ?').run(String(reference));
      return result.changes > 0;
    },

    getStats() {
      let dbSizeBytes = 0;
      try {
        dbSizeBytes = fs.statSync(dbPath).size;
      } catch {
        dbSizeBytes = 0;
      }

      const countOf = (table, where = '') => {
        const row = db.prepare(`SELECT COUNT(*) AS cnt FROM ${table} ${where}`).get();
        return Number(row?.cnt || 0);
      };

      return {
        engine: 'SQLite',
        dbPath,
        dbSizeBytes,
        counts: {
          services: countOf('services'),
          lookbookItems: countOf('lookbook_items'),
          clients: countOf('clients'),
          bookings: countOf('bookings'),
          pendingBookings: countOf('bookings', "WHERE status = 'pending'"),
          notifications: countOf('sent_notifications'),
        },
      };
    },
  };

  dbCache.set(dbPath, api);
  return api;
}
