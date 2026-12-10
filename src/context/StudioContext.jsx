import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADD_ONS,
  BOOKING_DEPOSIT_ZMW,
  DEFAULT_HERO_SLIDES,
  LENGTH_OPTIONS,
  LOOKBOOK_ITEMS,
  POLICIES,
  SERVICES,
  STUDIO_INFO,
} from '../data/salonData';
import {
  clearStudioConfig,
  loadStudioConfig,
  saveStudioConfigToDb,
} from '../utils/studioDb';
import { resolveAssetUrl } from '../utils/assetUrl';

export const CURRENCY_PRESETS = [
  { code: 'ZMW', label: 'Zambian Kwacha (ZMW)', symbol: 'ZMW', position: 'prefix_space' },
  { code: 'USD', label: 'US Dollar ($)', symbol: '$', position: 'prefix' },
  { code: 'ZAR', label: 'South African Rand (R)', symbol: 'R', position: 'prefix_space' },
  { code: 'GBP', label: 'British Pound (£)', symbol: '£', position: 'prefix' },
  { code: 'EUR', label: 'Euro (€)', symbol: '€', position: 'prefix' },
  { code: 'KES', label: 'Kenyan Shilling (KSh)', symbol: 'KSh', position: 'prefix_space' },
  { code: 'NGN', label: 'Nigerian Naira (₦)', symbol: '₦', position: 'prefix' },
];

export const DEFAULT_ADMIN_CREDENTIALS = {
  username: 'tulumbe',
  password: 'Qwerty12',
};

const DEFAULT_CLIENTS = [
  {
    id: 'cli-1',
    name: 'Thandiwe Mulenga',
    email: 'thandiwe.m@example.com',
    phone: '0977 412 101',
    lastService: 'Boho Goddess Knotless',
  },
  {
    id: 'cli-2',
    name: 'Natasha Kabwe',
    email: 'natasha.k@example.com',
    phone: '0966 308 542',
    lastService: 'Royal Fulani Tribal Braids',
  },
  {
    id: 'cli-3',
    name: 'Chipo Lungu',
    email: 'chipo.l@example.com',
    phone: '0979 882 119',
    lastService: 'Signature Gel Polish Manicure',
  },
];

const DEFAULT_CONFIG = {
  brand: {
    name: STUDIO_INFO.name,
    subLabel: 'Beauty Salon',
    tagline: STUDIO_INFO.tagline,
    logoUrl: '/images/chamas-emblem.png',
    studioImage: '/images/uploads/studio-image_6d49f555-1796853296488-495020.webp',
    address: STUDIO_INFO.address,
    phone: STUDIO_INFO.phone,
    whatsappDisplay: STUDIO_INFO.whatsappDisplay,
    whatsappNumber: STUDIO_INFO.whatsappNumber,
    email: STUDIO_INFO.email,
    instagram: STUDIO_INFO.instagram,
    hours: STUDIO_INFO.hours,
    aboutText:
      'Founded by master braider Chama, our studio was created to reimagine the braiding salon experience—replacing long waits and painful pulling with calm hospitality, botanical scalp care, and unhurried artistry.',
  },
  currency: {
    code: 'ZMW',
    symbol: 'ZMW',
    position: 'prefix_space',
  },
  bookingDeposit: BOOKING_DEPOSIT_ZMW,
  services: SERVICES,
  lengthOptions: LENGTH_OPTIONS,
  addOns: ADD_ONS,
  carouselSlides: DEFAULT_HERO_SLIDES,
  lookbookItems: LOOKBOOK_ITEMS,
  policies: POLICIES.map((p, idx) => ({ id: `pol-${idx + 1}`, ...p })),
  policyNote: {
    title: 'Unsure which size or length suits your hair?',
    body: 'Include a quick note about your hair density or desired look when booking—Chama reviews every intake note before your appointment.',
  },
  promo: {
    enabled: true,
    showPopup: false,
    theme: 'noir',
    badge: 'BLACK FRIDAY',
    headline: 'Black Friday Beauty Deal — 20% OFF all Knotless Braids & Gel Polish!',
    promoCode: 'CHAMA20',
    discountPercent: 20,
    validUntil: 'Limited Time Only',
    ctaText: 'Claim Offer',
  },
  clients: DEFAULT_CLIENTS,
  sentNotifications: [],
  adminAccount: DEFAULT_ADMIN_CREDENTIALS,
};

const StudioContext = createContext(null);

function normalizeConfigAssets(cfg) {
  if (!cfg) return cfg;
  return {
    ...cfg,
    brand: cfg.brand
      ? {
          ...cfg.brand,
          logoUrl: resolveAssetUrl(cfg.brand.logoUrl),
          studioImage: resolveAssetUrl(cfg.brand.studioImage),
        }
      : cfg.brand,
    services: Array.isArray(cfg.services)
      ? cfg.services.map((s) => ({ ...s, image: resolveAssetUrl(s.image) }))
      : cfg.services,
    carouselSlides: Array.isArray(cfg.carouselSlides)
      ? cfg.carouselSlides.map((s) => ({ ...s, image: resolveAssetUrl(s.image) }))
      : cfg.carouselSlides,
    lookbookItems: Array.isArray(cfg.lookbookItems)
      ? cfg.lookbookItems.map((item) => ({ ...item, image: resolveAssetUrl(item.image) }))
      : cfg.lookbookItems,
  };
}

const INITIAL_CONFIG = normalizeConfigAssets(DEFAULT_CONFIG);

export function StudioProvider({ children }) {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [hydrated, setHydrated] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveError, setSaveError] = useState('');
  const latestConfigRef = useRef(INITIAL_CONFIG);

  const commitConfig = useCallback((updater, { autoPersist = false } = {}) => {
    const rawNext = typeof updater === 'function' ? updater(latestConfigRef.current) : updater;
    const next = normalizeConfigAssets(rawNext);
    latestConfigRef.current = next;
    setConfig(next);
    setSaveError('');
    if (autoPersist) {
      saveStudioConfigToDb(next).then((res) => {
        if (res.ok) {
          setLastSavedAt(new Date().toISOString());
        }
      });
    } else {
      setHasUnsavedChanges(true);
    }
  }, []);

  const saveToDatabase = useCallback(async () => {
    setIsSaving(true);
    setSaveError('');
    const result = await saveStudioConfigToDb(latestConfigRef.current);
    setIsSaving(false);
    if (result.ok) {
      if (result.config) {
        const normalized = normalizeConfigAssets(result.config);
        latestConfigRef.current = normalized;
        setConfig((prev) => normalizeConfigAssets({ ...prev, ...normalized }));
      }
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toISOString());
    } else {
      setSaveError(result.error || 'Could not save changes to database.');
    }
    return result;
  }, []);

  useEffect(() => {
    let mounted = true;
    loadStudioConfig().then((saved) => {
      if (mounted && saved) {
        setConfig((prev) => {
          const merged = {
            ...prev,
            ...saved,
            brand: { ...prev.brand, ...(saved.brand || {}) },
            currency: { ...prev.currency, ...(saved.currency || {}) },
            services: Array.isArray(saved.services) ? saved.services : prev.services,
            lengthOptions: Array.isArray(saved.lengthOptions)
              ? saved.lengthOptions
              : prev.lengthOptions,
            addOns: Array.isArray(saved.addOns) ? saved.addOns : prev.addOns,
            promo: { ...prev.promo, ...(saved.promo || {}) },
            policies: Array.isArray(saved.policies) ? saved.policies : prev.policies,
            policyNote: { ...prev.policyNote, ...(saved.policyNote || {}) },
            clients: Array.isArray(saved.clients) ? saved.clients : prev.clients,
            sentNotifications: Array.isArray(saved.sentNotifications)
              ? saved.sentNotifications
              : prev.sentNotifications,
            adminAccount: {
              ...prev.adminAccount,
              ...(saved.adminAccount || {}),
              username: saved.adminAccount?.username || prev.adminAccount.username,
            },
          };
          const normalized = normalizeConfigAssets(merged);
          latestConfigRef.current = normalized;
          return normalized;
        });
      }
      if (mounted) setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Keep browser tab title & favicon synced with uploaded logo and brand name
  useEffect(() => {
    document.title = `${config.brand.name} — ${config.brand.subLabel}`;
    const link = document.querySelector("link[rel='icon']");
    if (link && config.brand.logoUrl) {
      link.href = config.brand.logoUrl;
    }
  }, [config.brand.name, config.brand.subLabel, config.brand.logoUrl]);

  const formatPrice = useCallback(
    (amount) => {
      const formatted = Number(amount || 0).toLocaleString('en-US');
      const { symbol, position } = config.currency;
      if (position === 'suffix_space') return `${formatted} ${symbol}`;
      if (position === 'prefix') return `${symbol}${formatted}`;
      return `${symbol} ${formatted}`;
    },
    [config.currency]
  );

  const buildWhatsAppOrderUrl = useCallback(
    (record) => {
      const cleanNumber = (config.brand.whatsappNumber || '260972718659').replace(/[^\d]/g, '');
      const lines = [
        `Hello ${config.brand.name}! I would like to confirm my salon booking:`,
        ``,
        `*Booking Ref:* ${record.reference}`,
        `*Client Name:* ${record.clientName}`,
        `*Phone:* ${record.clientPhone}`,
        record.clientEmail ? `*Email:* ${record.clientEmail}` : null,
        `*Service:* ${record.serviceName}${
          record.length && record.length !== 'Standard' ? ` (${record.length})` : ''
        }`,
        record.addOns && record.addOns.length > 0 ? `*Add-ons:* ${record.addOns.join(', ')}` : null,
        record.hairShade && record.hairShade !== 'N/A'
          ? `*Braiding Hair Shade:* ${record.hairShade}`
          : null,
        record.nailShade && record.nailShade !== 'N/A'
          ? `*Nail Polish Shade:* ${record.nailShade}`
          : null,
        `*Preferred Date:* ${record.dateLabel}`,
        `*Arrival Time:* ${record.timeSlot}`,
        record.promoCode ? `*Promo Applied:* ${record.promoCode} (${record.discountPercent}% OFF)` : null,
        `*Estimated Total:* ${formatPrice(record.totalPrice)}`,
        `*Booking Retainer:* ${formatPrice(record.depositDue || config.bookingDeposit)}`,
        record.notes ? `*Notes:* ${record.notes}` : null,
      ].filter((line) => line !== null);

      return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    },
    [config.brand.name, config.brand.whatsappNumber, config.bookingDeposit, formatPrice]
  );

  const updateBrand = useCallback(
    (patch) => {
      commitConfig((prev) => ({ ...prev, brand: { ...prev.brand, ...patch } }));
    },
    [commitConfig]
  );

  const updateCurrency = useCallback(
    (nextCurrency) => {
      commitConfig((prev) => ({ ...prev, currency: { ...prev.currency, ...nextCurrency } }));
    },
    [commitConfig]
  );

  const updateBookingDeposit = useCallback(
    (amount) => {
      commitConfig((prev) => ({ ...prev, bookingDeposit: Math.max(0, Number(amount) || 0) }));
    },
    [commitConfig]
  );

  const updateServices = useCallback(
    (nextServices) => {
      commitConfig((prev) => ({ ...prev, services: nextServices }));
    },
    [commitConfig]
  );

  const updateLengthOptions = useCallback(
    (nextLengths) => {
      commitConfig((prev) => ({ ...prev, lengthOptions: nextLengths }));
    },
    [commitConfig]
  );

  const updateAddOns = useCallback(
    (nextAddOns) => {
      commitConfig((prev) => ({ ...prev, addOns: nextAddOns }));
    },
    [commitConfig]
  );

  const updateCarouselSlides = useCallback(
    (nextSlides) => {
      commitConfig((prev) => ({ ...prev, carouselSlides: nextSlides }));
    },
    [commitConfig]
  );

  const updateLookbookItems = useCallback(
    (nextItems) => {
      commitConfig((prev) => ({ ...prev, lookbookItems: nextItems }));
    },
    [commitConfig]
  );

  const updatePromo = useCallback(
    (patch) => {
      commitConfig((prev) => ({ ...prev, promo: { ...prev.promo, ...patch } }));
    },
    [commitConfig]
  );

  const updatePolicies = useCallback(
    (nextPolicies) => {
      commitConfig((prev) => ({ ...prev, policies: nextPolicies }));
    },
    [commitConfig]
  );

  const updatePolicyNote = useCallback(
    (patch) => {
      commitConfig((prev) => ({ ...prev, policyNote: { ...prev.policyNote, ...patch } }));
    },
    [commitConfig]
  );

  const addClient = useCallback(
    (client) => {
      const cleanEmail = (client.email || '').trim().toLowerCase();
      const cleanPhone = (client.phone || '').trim();
      if (!cleanEmail && !cleanPhone) return;
      commitConfig(
        (prev) => {
          const exists = prev.clients.some(
            (c) =>
              (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) ||
              (cleanPhone &&
                c.phone &&
                c.phone.replace(/[^\d]/g, '') === cleanPhone.replace(/[^\d]/g, ''))
          );
          if (exists) {
            return {
              ...prev,
              clients: prev.clients.map((c) => {
                const match =
                  (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) ||
                  (cleanPhone &&
                    c.phone &&
                    c.phone.replace(/[^\d]/g, '') === cleanPhone.replace(/[^\d]/g, ''));
                return match
                  ? {
                      ...c,
                      name: client.name?.trim() || c.name,
                      email: cleanEmail || c.email,
                      phone: cleanPhone || c.phone,
                      lastService: client.lastService || c.lastService,
                    }
                  : c;
              }),
            };
          }
          return {
            ...prev,
            clients: [
              {
                id: `cli-${Date.now()}`,
                name: client.name?.trim() || 'Salon Client',
                email: cleanEmail,
                phone: cleanPhone,
                lastService: client.lastService || 'New Client',
              },
              ...prev.clients,
            ],
          };
        },
        { autoPersist: true }
      );
    },
    [commitConfig]
  );

  const removeClient = useCallback(
    (clientId) => {
      commitConfig((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== clientId),
      }));
    },
    [commitConfig]
  );

  const logSentNotification = useCallback(
    (entry) => {
      commitConfig(
        (prev) => ({
          ...prev,
          sentNotifications: [
            {
              id: `notif-${Date.now()}`,
              sentAt: new Date().toISOString(),
              ...entry,
            },
            ...prev.sentNotifications.slice(0, 19),
          ],
        }),
        { autoPersist: true }
      );
    },
    [commitConfig]
  );

  const updateAdminAccount = useCallback(
    (patch) => {
      commitConfig((prev) => ({ ...prev, adminAccount: { ...prev.adminAccount, ...patch } }));
    },
    [commitConfig]
  );

  const resetAllSettings = useCallback(async () => {
    setHasUnsavedChanges(false);
    setSaveError('');
    await clearStudioConfig();
    latestConfigRef.current = INITIAL_CONFIG;
    setConfig(INITIAL_CONFIG);
  }, []);

  const value = useMemo(
    () => ({
      config,
      hydrated,
      hasUnsavedChanges,
      isSaving,
      lastSavedAt,
      saveError,
      saveToDatabase,
      formatPrice,
      buildWhatsAppOrderUrl,
      updateBrand,
      updateCurrency,
      updateBookingDeposit,
      updateServices,
      updateLengthOptions,
      updateAddOns,
      updateCarouselSlides,
      updateLookbookItems,
      updatePromo,
      updatePolicies,
      updatePolicyNote,
      addClient,
      removeClient,
      logSentNotification,
      updateAdminAccount,
      resetAllSettings,
    }),
    [
      config,
      hydrated,
      hasUnsavedChanges,
      isSaving,
      lastSavedAt,
      saveError,
      saveToDatabase,
      formatPrice,
      buildWhatsAppOrderUrl,
      updateBrand,
      updateCurrency,
      updateBookingDeposit,
      updateServices,
      updateLengthOptions,
      updateAddOns,
      updateCarouselSlides,
      updateLookbookItems,
      updatePromo,
      updatePolicies,
      updatePolicyNote,
      addClient,
      removeClient,
      logSentNotification,
      updateAdminAccount,
      resetAllSettings,
    ]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
