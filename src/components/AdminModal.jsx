import React, { useCallback, useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assetUrl';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Coins,
  Copy,
  Database,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/salonData';
import { CURRENCY_PRESETS, useStudio } from '../context/StudioContext';
import {
  deleteBooking,
  deleteStoredImage,
  fetchBookings,
  getStorageInfo,
  listStoredImages,
  updateBooking,
  uploadImageFile,
} from '../utils/studioDb';

const SESSION_KEY = 'chamas_admin_authed_v1';

const PROMO_TEMPLATES = [
  {
    id: 'black-friday',
    label: 'Black Friday Deal',
    values: {
      enabled: true,
      theme: 'noir',
      badge: 'BLACK FRIDAY',
      headline: 'Black Friday Beauty Deal — 20% OFF all Knotless Braids & Gel Polish!',
      promoCode: 'CHAMA20',
      discountPercent: 20,
      validUntil: 'Ends Friday Midnight',
      ctaText: 'Claim Black Friday Deal',
    },
  },
  {
    id: 'festive',
    label: 'Festive Glow Special',
    values: {
      enabled: true,
      theme: 'crimson',
      badge: 'FESTIVE SPECIAL',
      headline: 'Holiday Ready! 15% OFF Boho Goddess Braids + Free Nail Glaze',
      promoCode: 'GLOW15',
      discountPercent: 15,
      validUntil: 'Valid all December',
      ctaText: 'Book Holiday Chair',
    },
  },
  {
    id: 'midweek',
    label: 'Mid-Week Studio Offer',
    values: {
      enabled: true,
      theme: 'terracotta',
      badge: 'TUESDAY – THURSDAY',
      headline: 'Mid-Week Treat — Enjoy 10% OFF any Braiding or Nail Bar appointment',
      promoCode: 'MIDWEEK10',
      discountPercent: 10,
      validUntil: 'Tue–Thu slots only',
      ctaText: 'Book Mid-Week',
    },
  },
];

const PROMO_THEMES = [
  { id: 'noir', label: 'Black Friday Noir', swatch: '#120c09' },
  { id: 'terracotta', label: 'Terracotta Glow', swatch: '#b5653b' },
  { id: 'gold', label: 'Champagne Gold', swatch: '#c89b5e' },
  { id: 'crimson', label: 'Holiday Crimson', swatch: '#6b1d28' },
];

export default function AdminModal({ onClose }) {
  const {
    config,
    hasUnsavedChanges,
    isSaving,
    lastSavedAt,
    saveError,
    saveToDatabase,
    formatPrice,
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
  } = useStudio();

  const [isAuthed, setIsAuthed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Login state (username-based)
  const [loginUsername, setLoginUsername] = useState(config.adminAccount.username || 'chama');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard UI state
  const [activeTab, setActiveTab] = useState('brand');
  const [toast, setToast] = useState('');

  // Client Email Notification state
  const [selectedClientIds, setSelectedClientIds] = useState(() =>
    config.clients.map((c) => c.id)
  );
  const [extraRecipientEmail, setExtraRecipientEmail] = useState('');
  const [extraWhatsAppPhone, setExtraWhatsAppPhone] = useState('');
  const [waQueueOpen, setWaQueueOpen] = useState(false);
  const [waSentIds, setWaSentIds] = useState([]);
  const [emailSubject, setEmailSubject] = useState(
    `${config.promo.badge || 'Special Offer'} at ${config.brand.name}!`
  );
  const [emailBody, setEmailBody] = useState(
    `Hello lovely,\n\n${config.promo.headline}\n${
      config.promo.promoCode ? `Use code: ${config.promo.promoCode}\n` : ''
    }\nBook your chair online or message us on WhatsApp at ${
      config.brand.whatsappDisplay
    }.\n\nWarm regards,\n${config.brand.name}`
  );
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  // New carousel slide form
  const [newSlideTitle, setNewSlideTitle] = useState('');
  const [newSlideCategory, setNewSlideCategory] = useState('Signature Knotless');
  const [newSlideSubtitle, setNewSlideSubtitle] = useState('');
  const [newSlidePrice, setNewSlidePrice] = useState('950');
  const [newSlideImage, setNewSlideImage] = useState('');

  // New lookbook item form
  const [newLookTitle, setNewLookTitle] = useState('');
  const [newLookCategory, setNewLookCategory] = useState('Knotless');
  const [newLookShade, setNewLookShade] = useState('Natural Espresso (#1B)');
  const [newLookImage, setNewLookImage] = useState('');

  // New service form (full info configurable)
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcCategory, setNewSvcCategory] = useState('Knotless');
  const [newSvcPrice, setNewSvcPrice] = useState('600');
  const [newSvcDuration, setNewSvcDuration] = useState('3 hrs');
  const [newSvcBadge, setNewSvcBadge] = useState('');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcHairIncluded, setNewSvcHairIncluded] = useState(true);
  const [newSvcSupportsLength, setNewSvcSupportsLength] = useState(true);
  const [newSvcImage, setNewSvcImage] = useState('');
  const [expandedServiceId, setExpandedServiceId] = useState(null);

  // New add-on form
  const [newAddOnLabel, setNewAddOnLabel] = useState('');
  const [newAddOnPrice, setNewAddOnPrice] = useState('150');
  const [newAddOnNote, setNewAddOnNote] = useState('');

  // New policy form
  const [newPolicyQuestion, setNewPolicyQuestion] = useState('');
  const [newPolicyAnswer, setNewPolicyAnswer] = useState('');

  // Account security form
  const [newAdminUsername, setNewAdminUsername] = useState(config.adminAccount.username || 'chama');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [securityMsg, setSecurityMsg] = useState({ type: '', text: '' });

  // Persistent system images folder state
  const [storedImagesDir, setStoredImagesDir] = useState('');
  const [storedImages, setStoredImages] = useState([]);
  const [loadingStoredImages, setLoadingStoredImages] = useState(false);

  // SQLite bookings & database stats state
  const [dbBookings, setDbBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [dbStats, setDbStats] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const refreshStoredImages = useCallback(async () => {
    setLoadingStoredImages(true);
    try {
      const data = await listStoredImages();
      setStoredImagesDir(data.imagesDir || '');
      setStoredImages(Array.isArray(data.images) ? data.images : []);
    } catch {
      // Storage API unavailable (static mode)
    } finally {
      setLoadingStoredImages(false);
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const list = await fetchBookings();
      setDbBookings(list);
    } catch {
      // Bookings API unavailable
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  const refreshDbStats = useCallback(async () => {
    try {
      const info = await getStorageInfo();
      setDbStats(info);
    } catch {
      // Storage info unavailable
    }
  }, []);

  useEffect(() => {
    if (isAuthed) {
      refreshStoredImages();
      refreshBookings();
      refreshDbStats();
    }
  }, [isAuthed, activeTab, refreshStoredImages, refreshBookings, refreshDbStats]);

  const handleBookingStatusChange = async (reference, nextStatus) => {
    try {
      const updated = await updateBooking(reference, { status: nextStatus });
      if (updated) {
        setDbBookings((prev) =>
          prev.map((b) => (b.reference === reference ? updated : b))
        );
        refreshDbStats();
        showToast(`Booking ${reference} marked as ${nextStatus}.`);
      }
    } catch {
      showToast('Could not update booking status.');
    }
  };

  const handleDeleteAdminBooking = async (reference) => {
    if (!window.confirm(`Permanently delete booking ${reference} from the database?`)) {
      return;
    }
    try {
      await deleteBooking(reference);
      setDbBookings((prev) => prev.filter((b) => b.reference !== reference));
      refreshDbStats();
      showToast(`Deleted booking ${reference}.`);
    } catch {
      showToast('Could not delete booking.');
    }
  };

  const buildAdminClientWhatsAppUrl = (booking) => {
    const digits = String(booking.clientPhone || '').replace(/[^\d]/g, '');
    const intl = digits.startsWith('0') && digits.length === 10 ? `260${digits.slice(1)}` : digits;
    if (!intl) return null;
    const msg = [
      `Hi ${booking.clientName}! This is ${config.brand.name}.`,
      `Your booking ${booking.reference} for ${booking.serviceName} on ${booking.dateLabel} at ${booking.timeSlot} is currently *${String(
        booking.status || 'pending'
      ).toUpperCase()}*.`,
      `Estimated total: ${formatPrice(booking.totalPrice)}.`,
    ].join('\n');
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  };

  const pendingBookingsCount = dbBookings.filter((b) => b.status === 'pending').length;

  const filteredBookings = dbBookings.filter((b) => {
    if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) {
      return false;
    }
    if (bookingSearch.trim()) {
      const q = bookingSearch.trim().toLowerCase();
      return (
        String(b.reference || '').toLowerCase().includes(q) ||
        String(b.clientName || '').toLowerCase().includes(q) ||
        String(b.clientPhone || '').toLowerCase().includes(q) ||
        String(b.serviceName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const formatBytes = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleDirectFolderUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    let uploadedCount = 0;
    for (const file of files) {
      try {
        const res = await uploadImageFile(file, { category: 'library', maxDimension: 1600 });
        if (res.persistedToDisk) uploadedCount += 1;
      } catch {
        // continue remaining files
      }
    }
    e.target.value = '';
    await refreshStoredImages();
    if (uploadedCount > 0) {
      showToast(
        `Saved ${uploadedCount} image${uploadedCount > 1 ? 's' : ''} to system folder!`
      );
    } else {
      showToast('Could not upload image to system folder.');
    }
  };

  const handleDeleteStoredImage = async (filename) => {
    if (
      !window.confirm(
        `Delete "${filename}" from the system images folder? Any slide or card using it will lose its image.`
      )
    ) {
      return;
    }
    try {
      await deleteStoredImage(filename);
      await refreshStoredImages();
      showToast(`Deleted ${filename}`);
    } catch {
      showToast('Could not delete image.');
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const expectedUsername = (config.adminAccount.username || 'chama').trim().toLowerCase();
    const okUser = loginUsername.trim().toLowerCase() === expectedUsername;
    const okPass = loginPassword === config.adminAccount.password;
    if (!okUser || !okPass) {
      setLoginError('Invalid admin username or password. Please try again.');
      return;
    }
    setLoginError('');
    setIsAuthed(true);
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setIsAuthed(false);
    setLoginPassword('');
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const saved = await uploadImageFile(file, {
        category: 'logo',
        maxDimension: 512,
        preservePng: true,
      });
      updateBrand({ logoUrl: saved.url });
      refreshStoredImages();
      showToast(saved.persistedToDisk ? 'Logo saved to system folder!' : 'Logo updated live!');
    } catch {
      showToast('Could not read logo image.');
    }
    e.target.value = '';
  };

  const handleWhatsAppChange = (raw) => {
    const digits = raw.replace(/[^\d]/g, '');
    let intl = digits;
    if (digits.startsWith('0') && digits.length === 10) {
      intl = `260${digits.slice(1)}`;
    }
    updateBrand({
      whatsappDisplay: raw,
      whatsappNumber: intl || '260977962687',
      phone: intl.startsWith('260') ? `+${intl.slice(0, 3)} ${intl.slice(3, 6)} ${intl.slice(6, 9)} ${intl.slice(9)}` : raw,
    });
  };

  const handleReplaceSlideImage = async (slideId, file) => {
    if (!file) return;
    try {
      const saved = await uploadImageFile(file, { category: 'slide', maxDimension: 1400 });
      const next = config.carouselSlides.map((s) =>
        s.id === slideId ? { ...s, image: saved.url } : s
      );
      updateCarouselSlides(next);
      refreshStoredImages();
      showToast(
        saved.persistedToDisk ? 'Carousel image saved to system folder!' : 'Carousel image updated!'
      );
    } catch {
      showToast('Could not upload carousel image.');
    }
  };

  const handleUpdateSlideField = (slideId, field, value) => {
    const next = config.carouselSlides.map((s) =>
      s.id === slideId ? { ...s, [field]: value } : s
    );
    updateCarouselSlides(next);
  };

  const handleMoveSlide = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= config.carouselSlides.length) return;
    const copy = [...config.carouselSlides];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const renumbered = copy.map((slide, idx) => ({
      ...slide,
      number: String(idx + 1).padStart(2, '0'),
    }));
    updateCarouselSlides(renumbered);
    showToast('Slide order updated.');
  };

  const handleDeleteSlide = (slideId) => {
    if (config.carouselSlides.length <= 1) {
      showToast('Keep at least 1 carousel slide.');
      return;
    }
    const filtered = config.carouselSlides
      .filter((s) => s.id !== slideId)
      .map((slide, idx) => ({ ...slide, number: String(idx + 1).padStart(2, '0') }));
    updateCarouselSlides(filtered);
    showToast('Carousel slide removed.');
  };

  const handleAddSlide = (e) => {
    e.preventDefault();
    if (!newSlideImage || !newSlideTitle.trim()) {
      showToast('Please upload an image and enter a slide title.');
      return;
    }
    const nextNum = String(config.carouselSlides.length + 1).padStart(2, '0');
    const newSlide = {
      id: `slide-${Date.now()}`,
      number: nextNum,
      shortLabel: newSlideTitle.trim().split(' ').slice(0, 2).join(' '),
      category: newSlideCategory.trim() || 'Signature Style',
      title: newSlideTitle.trim(),
      subtitle: newSlideSubtitle.trim() || 'Crafted in our studio · Hair included',
      priceAmount: Number(newSlidePrice) || 850,
      serviceId: config.services[0]?.id || null,
      image: newSlideImage,
      alt: newSlideTitle.trim(),
    };
    updateCarouselSlides([...config.carouselSlides, newSlide]);
    setNewSlideTitle('');
    setNewSlideSubtitle('');
    setNewSlideImage('');
    showToast('New slide added to landing carousel!');
  };

  const handleReplaceLookbookImage = async (itemId, file) => {
    if (!file) return;
    try {
      const saved = await uploadImageFile(file, { category: 'lookbook', maxDimension: 1200 });
      const next = config.lookbookItems.map((item) =>
        item.id === itemId ? { ...item, image: saved.url } : item
      );
      updateLookbookItems(next);
      refreshStoredImages();
      showToast(
        saved.persistedToDisk ? 'Lookbook photo saved to system folder!' : 'Lookbook photo updated!'
      );
    } catch {
      showToast('Could not upload lookbook photo.');
    }
  };

  const handleAddLookbookItem = (e) => {
    e.preventDefault();
    if (!newLookImage || !newLookTitle.trim()) {
      showToast('Upload a photo and add a title for the lookbook.');
      return;
    }
    const nextItem = {
      id: `lb-${Date.now()}`,
      title: newLookTitle.trim(),
      category: newLookCategory,
      image: newLookImage,
      shade: newLookShade.trim() || 'Custom Studio Shade',
      duration: 'By Appointment',
      caption: 'Real finish crafted at Chama’s Braids Beauty Salon.',
      featured: false,
    };
    updateLookbookItems([nextItem, ...config.lookbookItems]);
    setNewLookTitle('');
    setNewLookImage('');
    showToast('Added to Lookbook gallery!');
  };

  const handleDeleteLookbookItem = (itemId) => {
    updateLookbookItems(config.lookbookItems.filter((item) => item.id !== itemId));
    showToast('Lookbook item removed.');
  };

  const handleServicePriceChange = (serviceId, field, value) => {
    const next = config.services.map((svc) =>
      svc.id === serviceId
        ? { ...svc, [field]: field === 'basePrice' ? Math.max(0, Number(value) || 0) : value }
        : svc
    );
    updateServices(next);
  };

  const handleReplaceServiceImage = async (serviceId, file) => {
    if (!file) return;
    try {
      const saved = await uploadImageFile(file, { category: 'service', maxDimension: 640 });
      const next = config.services.map((svc) =>
        svc.id === serviceId ? { ...svc, image: saved.url } : svc
      );
      updateServices(next);
      refreshStoredImages();
      showToast(
        saved.persistedToDisk
          ? 'Service thumbnail saved to system folder!'
          : 'Service thumbnail updated!'
      );
    } catch {
      showToast('Could not upload service image.');
    }
  };

  const handleAddService = (e) => {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    const isNail = newSvcCategory === 'Nail Bar & Polish';
    const created = {
      id: `svc-${Date.now()}`,
      name: newSvcName.trim(),
      category: newSvcCategory,
      tagline: newSvcBadge.trim() || 'Signature studio service',
      description:
        newSvcDesc.trim() || 'Crafted with gentle care in our Chama’s Braids studio.',
      basePrice: Math.max(0, Number(newSvcPrice) || 0),
      duration: newSvcDuration.trim() || '3 hrs',
      hairIncluded: isNail ? false : newSvcHairIncluded,
      isNailService: isNail,
      badge: newSvcBadge.trim() || null,
      supportsLength: isNail ? false : newSvcSupportsLength,
      image:
        newSvcImage ||
        resolveAssetUrl(isNail ? '/images/style-nails.jpg' : '/images/client-knotless-long.jpg'),
    };
    updateServices([created, ...config.services]);
    setNewSvcName('');
    setNewSvcBadge('');
    setNewSvcDesc('');
    setNewSvcImage('');
    showToast('New service added to menu!');
  };

  const handleUpdateLengthOption = (lengthId, field, value) => {
    updateLengthOptions(
      config.lengthOptions.map((opt) =>
        opt.id === lengthId
          ? {
              ...opt,
              [field]: field === 'priceDelta' ? Math.max(0, Number(value) || 0) : value,
            }
          : opt
      )
    );
  };

  const handleUpdateAddOn = (addOnId, field, value) => {
    updateAddOns(
      config.addOns.map((a) =>
        a.id === addOnId
          ? { ...a, [field]: field === 'price' ? Math.max(0, Number(value) || 0) : value }
          : a
      )
    );
  };

  const handleAddAddOn = (e) => {
    e.preventDefault();
    if (!newAddOnLabel.trim()) return;
    updateAddOns([
      ...config.addOns,
      {
        id: `addon-${Date.now()}`,
        label: newAddOnLabel.trim(),
        price: Math.max(0, Number(newAddOnPrice) || 0),
        note: newAddOnNote.trim() || 'Optional salon enhancement',
      },
    ]);
    setNewAddOnLabel('');
    setNewAddOnNote('');
    showToast('Add-on added to booking options!');
  };

  const handleDeleteAddOn = (addOnId) => {
    updateAddOns(config.addOns.filter((a) => a.id !== addOnId));
    showToast('Add-on removed.');
  };

  const handleUpdateHoursRow = (idx, field, value) => {
    const next = config.brand.hours.map((row, i) =>
      i === idx ? { ...row, [field]: value } : row
    );
    updateBrand({ hours: next });
  };

  const handleAddHoursRow = () => {
    updateBrand({
      hours: [...config.brand.hours, { days: 'Special Hours', time: '09:00 – 17:00' }],
    });
  };

  const handleRemoveHoursRow = (idx) => {
    if (config.brand.hours.length <= 1) return;
    updateBrand({ hours: config.brand.hours.filter((_, i) => i !== idx) });
  };

  const handleStudioImageUpload = async (file) => {
    if (!file) return;
    try {
      const saved = await uploadImageFile(file, { category: 'studio', maxDimension: 1400 });
      updateBrand({ studioImage: saved.url });
      refreshStoredImages();
      showToast(
        saved.persistedToDisk
          ? 'Studio photo saved to system folder!'
          : 'Studio sanctuary photo updated!'
      );
    } catch {
      showToast('Could not upload studio photo.');
    }
  };

  const handleDeleteService = (serviceId) => {
    if (config.services.length <= 1) {
      showToast('Keep at least 1 service on the menu.');
      return;
    }
    updateServices(config.services.filter((s) => s.id !== serviceId));
    showToast('Service deleted.');
  };

  const handleAddPolicy = (e) => {
    e.preventDefault();
    if (!newPolicyQuestion.trim() || !newPolicyAnswer.trim()) {
      showToast('Enter both a policy title and details.');
      return;
    }
    const created = {
      id: `pol-${Date.now()}`,
      question: newPolicyQuestion.trim(),
      answer: newPolicyAnswer.trim(),
    };
    updatePolicies([...config.policies, created]);
    setNewPolicyQuestion('');
    setNewPolicyAnswer('');
    showToast('Policy added to website!');
  };

  const handleUpdatePolicyField = (policyId, field, value) => {
    updatePolicies(
      config.policies.map((p) => (p.id === policyId ? { ...p, [field]: value } : p))
    );
  };

  const handleMovePolicy = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= config.policies.length) return;
    const copy = [...config.policies];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    updatePolicies(copy);
  };

  const handleDeletePolicy = (policyId) => {
    if (config.policies.length <= 1) {
      showToast('Keep at least 1 salon policy item.');
      return;
    }
    updatePolicies(config.policies.filter((p) => p.id !== policyId));
    showToast('Policy removed.');
  };

  const handleUpdateSecurity = async (e) => {
    e.preventDefault();
    if (currentPwd !== config.adminAccount.password) {
      setSecurityMsg({ type: 'error', text: 'Current password does not match.' });
      return;
    }
    if (newPwd && newPwd.length < 6) {
      setSecurityMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPwd && newPwd !== confirmPwd) {
      setSecurityMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    const cleanUsername = newAdminUsername.trim() || config.adminAccount.username || 'chama';
    updateAdminAccount({
      username: cleanUsername,
      password: newPwd || config.adminAccount.password,
    });
    const result = await saveToDatabase();
    setLoginUsername(cleanUsername);
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    if (result.ok) {
      setSecurityMsg({ type: 'ok', text: 'Admin username & password saved to database!' });
    } else {
      setSecurityMsg({ type: 'error', text: result.error || 'Could not save to database.' });
    }
  };

  const toggleClientSelection = (clientId) => {
    setSelectedClientIds((prev) =>
      prev.includes(clientId) ? prev.filter((id) => id !== clientId) : [...prev, clientId]
    );
  };

  const normalizeWhatsAppNumber = (raw) => {
    const digits = (raw || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    if (digits.startsWith('0') && digits.length === 10) return `260${digits.slice(1)}`;
    return digits;
  };

  const handleAddManualClient = (e) => {
    e.preventDefault();
    if (!newClientEmail.trim() && !newClientPhone.trim()) {
      showToast('Enter at least an email or WhatsApp number.');
      return;
    }
    addClient({
      name: newClientName.trim() || 'Salon Client',
      email: newClientEmail.trim(),
      phone: newClientPhone.trim(),
      lastService: 'Added by Admin',
    });
    setNewClientName('');
    setNewClientEmail('');
    setNewClientPhone('');
    showToast('Client added to directory!');
  };

  const getTargetEmails = () => {
    const picked = config.clients
      .filter((c) => selectedClientIds.includes(c.id) && c.email)
      .map((c) => c.email);
    const extras = extraRecipientEmail
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set([...picked, ...extras]));
  };

  const getTargetWhatsAppClients = () => {
    const picked = config.clients.filter(
      (c) => selectedClientIds.includes(c.id) && normalizeWhatsAppNumber(c.phone)
    );
    const extraClean = normalizeWhatsAppNumber(extraWhatsAppPhone);
    if (extraClean) {
      return [
        { id: 'extra-wa', name: extraWhatsAppPhone.trim(), phone: extraWhatsAppPhone.trim() },
        ...picked,
      ];
    }
    return picked;
  };

  const sendWhatsAppToTarget = (targetPhone, targetName, targetId = null) => {
    const cleanNum = normalizeWhatsAppNumber(targetPhone);
    if (!cleanNum) {
      showToast('No valid WhatsApp number provided.');
      return;
    }
    if (!emailBody.trim()) {
      showToast('Please enter a notification message.');
      return;
    }
    const text = emailSubject.trim()
      ? `*${emailSubject.trim()}*\n\n${emailBody.trim()}`
      : emailBody.trim();
    const url = `https://wa.me/${cleanNum}?text=${encodeURIComponent(text)}`;
    logSentNotification({
      channel: 'WhatsApp',
      subject: emailSubject.trim() || 'WhatsApp Notification',
      recipientCount: 1,
      recipientsPreview: `${targetName} (${targetPhone})`,
    });
    if (targetId) {
      setWaSentIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(`Opened WhatsApp for ${targetName} (${targetPhone})!`);
  };

  const handleSendWhatsAppBlast = () => {
    const targets = getTargetWhatsAppClients();
    if (targets.length === 0) {
      showToast('Select a client with a phone number or enter a WhatsApp number.');
      return;
    }
    if (targets.length === 1) {
      sendWhatsAppToTarget(targets[0].phone, targets[0].name, targets[0].id);
      return;
    }
    setWaSentIds([]);
    setWaQueueOpen(true);
    sendWhatsAppToTarget(targets[0].phone, targets[0].name, targets[0].id);
  };

  const applyEmailTemplate = (templateId) => {
    const brandName = config.brand.name;
    const wa = config.brand.whatsappDisplay;
    if (templateId === 'promo') {
      setEmailSubject(
        `${config.promo.badge || 'Special Promo'}: ${
          config.promo.discountPercent ? `${config.promo.discountPercent}% OFF ` : ''
        }at ${brandName}!`
      );
      setEmailBody(
        `Hello lovely,\n\nWe have a special treat for you at ${brandName}!\n\n${
          config.promo.headline
        }${config.promo.promoCode ? `\nPromo Code: ${config.promo.promoCode}` : ''}${
          config.promo.validUntil ? `\nOffer Period: ${config.promo.validUntil}` : ''
        }\n\nReserve your chair on our website or message us on WhatsApp at ${wa}.\n\nSee you soon,\n${brandName}`
      );
    } else if (templateId === 'reminder') {
      setEmailSubject(`Friendly Appointment Reminder — ${brandName}`);
      setEmailBody(
        `Hello lovely,\n\nJust a gentle reminder about your upcoming braiding or nail appointment at ${brandName}!\n\nPlease arrive with freshly washed, detangled, and stretched hair (or let us know if you'd like to add our wash & blow-dry prep).\n\nQuestions or need to adjust your time? Reply to this email or WhatsApp us on ${wa}.\n\nWarmly,\n${brandName}`
      );
    } else if (templateId === 'aftercare') {
      setEmailSubject(`Thank You for Visiting ${brandName} + Braid Care Tips`);
      setEmailBody(
        `Hello lovely,\n\nThank you so much for trusting ${brandName} with your crown! We loved having you in our chair.\n\nQuick tips to keep your style fresh for weeks:\n• Wrap nightly with a silk or satin scarf/bonnet\n• Lightly oil your scalp 2–3 times a week\n• Avoid heavy gels on roots to prevent buildup\n\nReady for your next refresh or gel nail polish? WhatsApp us anytime on ${wa}.\n\nWith love,\n${brandName}`
      );
    }
    showToast('Email template applied!');
  };

  const handleSendClientEmail = (e) => {
    e.preventDefault();
    const recipients = getTargetEmails();
    if (recipients.length === 0) {
      showToast('Select at least one client or enter an email.');
      return;
    }
    if (!emailSubject.trim() || !emailBody.trim()) {
      showToast('Please enter both a subject and message.');
      return;
    }

    const toField = recipients.length === 1 ? recipients[0] : '';
    const bccParam =
      recipients.length > 1 ? `bcc=${encodeURIComponent(recipients.join(','))}&` : '';
    const mailtoUrl = `mailto:${encodeURIComponent(toField)}?${bccParam}subject=${encodeURIComponent(
      emailSubject.trim()
    )}&body=${encodeURIComponent(emailBody.trim())}`;

    logSentNotification({
      channel: 'Email',
      subject: emailSubject.trim(),
      recipientCount: recipients.length,
      recipientsPreview: recipients.slice(0, 3).join(', '),
    });

    window.location.href = mailtoUrl;
    showToast(`Email opened for ${recipients.length} client${recipients.length > 1 ? 's' : ''}!`);
  };

  const handleCopyEmailBlast = () => {
    const recipients = getTargetEmails();
    const text = `Recipients: ${recipients.join(', ')}\nSubject: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast('Copied email list & message!');
  };

  const handleSaveToDatabase = async () => {
    const result = await saveToDatabase();
    if (result.ok) {
      await refreshDbStats();
      showToast('All changes saved to SQLite database!');
    } else {
      showToast(result.error || 'Failed to save to database.');
    }
  };

  const handleFactoryReset = async () => {
    if (!window.confirm('Reset logo, images, currency, and prices back to defaults?')) return;
    await resetAllSettings();
    await refreshDbStats();
    showToast('Studio settings restored to defaults.');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Chama's Braids Admin Account"
      onClick={onClose}
    >
      <div
        className={`modal-panel ${isAuthed ? 'admin-panel--wide' : 'admin-panel--login'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              Owner Studio Portal
            </span>
            <h3>{isAuthed ? 'Admin Dashboard' : 'Admin Sign In'}</h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {toast && (
              <span className="admin-toast">
                <Check size={14} /> {toast}
              </span>
            )}
            {isAuthed && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveToDatabase}
                disabled={isSaving}
                style={{ position: 'relative' }}
              >
                <Save size={14} /> {isSaving ? 'Saving…' : 'Save to Database'}
                {hasUnsavedChanges && !isSaving && <span className="admin-unsaved-dot" />}
              </button>
            )}
            {isAuthed && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
              >
                <LogOut size={14} /> Sign Out
              </button>
            )}
            <button
              type="button"
              className="modal-close"
              onClick={onClose}
              aria-label="Close admin panel"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {!isAuthed ? (
          <form className="modal-body" onSubmit={handleLogin}>
            <div className="admin-login-intro">
              <div className="admin-login-icon">
                <Lock size={22} />
              </div>
              <p>
                Sign in with your studio owner account to upload carousel &amp; gallery images,
                update your logo, switch currencies, and edit service prices.
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="admin-username" className="form-label">
                Admin Username
              </label>
              <div className="password-input-wrap">
                <input
                  id="admin-username"
                  type="text"
                  className="form-input"
                  placeholder="Enter admin username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
                <span className="password-eye-btn" style={{ pointerEvents: 'none' }}>
                  <User size={16} />
                </span>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="admin-password" className="form-label">
                Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter admin password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {loginError && (
              <p style={{ color: '#a83226', fontSize: '0.86rem', margin: '0 0 14px' }}>
                {loginError}
              </p>
            )}

            <div className="admin-hint-box">
              <strong>Default owner login:</strong> Username: <code>chama</code> · Password:{' '}
              <code>chama2026</code>
              <br />
              <span>You can change your username and password anytime inside the Account tab.</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 18 }}
            >
              Sign In to Admin Dashboard
            </button>
          </form>
        ) : (
          <div className="admin-shell">
            <div className="admin-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'brand'}
                className={`admin-tab ${activeTab === 'brand' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('brand')}
              >
                <Palette size={16} /> Brand &amp; Logo
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bookings'}
                className={`admin-tab ${activeTab === 'bookings' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('bookings')}
              >
                <Calendar size={16} /> Bookings
                {pendingBookingsCount > 0 && (
                  <span
                    style={{
                      marginLeft: 4,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: '#b5653b',
                      color: '#fff',
                    }}
                  >
                    {pendingBookingsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'currency'}
                className={`admin-tab ${activeTab === 'currency' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('currency')}
              >
                <Coins size={16} /> Currency &amp; Prices
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'images'}
                className={`admin-tab ${activeTab === 'images' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('images')}
              >
                <ImageIcon size={16} /> Upload Images
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'promos'}
                className={`admin-tab ${activeTab === 'promos' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('promos')}
              >
                <Megaphone size={16} /> Promotions
                {config.promo.enabled && <span className="admin-tab__dot" />}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'notify'}
                className={`admin-tab ${activeTab === 'notify' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('notify')}
              >
                <Mail size={16} /> Notify Clients
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'policies'}
                className={`admin-tab ${activeTab === 'policies' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('policies')}
              >
                <FileText size={16} /> Policies
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'account'}
                className={`admin-tab ${activeTab === 'account' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('account')}
              >
                <Shield size={16} /> Account
              </button>
            </div>

            <div className="modal-body admin-content">
              {/* TAB 1: BRAND & LOGO */}
              {activeTab === 'brand' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <h4 className="admin-card__title">Studio Logo</h4>
                    <p className="admin-card__desc">
                      Upload a PNG, JPG, or WEBP logo. It updates the header, footer, and browser
                      tab icon immediately.
                    </p>

                    <div className="logo-upload-row">
                      <div className="logo-preview-pair">
                        <div className="logo-preview-box logo-preview-box--light">
                          <img src={config.brand.logoUrl} alt="Logo on light header" />
                          <span>Header</span>
                        </div>
                        <div className="logo-preview-box logo-preview-box--dark">
                          <div className="logo-preview-medallion">
                            <img src={config.brand.logoUrl} alt="Logo on dark footer" />
                          </div>
                          <span>Footer</span>
                        </div>
                      </div>

                      <div className="logo-upload-actions">
                        <label className="btn btn-accent btn-sm" style={{ cursor: 'pointer' }}>
                          <Upload size={15} /> Upload New Logo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            updateBrand({ logoUrl: resolveAssetUrl('/images/chamas-emblem.png') });
                            showToast('Restored Chama’s default logo.');
                          }}
                        >
                          Use Default Logo
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Salon Details &amp; WhatsApp Orders</h4>
                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">Business Name</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.name}
                          onChange={(e) => updateBrand({ name: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Sub-Label</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.subLabel}
                          onChange={(e) => updateBrand({ subLabel: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">WhatsApp Order Number</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.whatsappDisplay}
                          onChange={(e) => handleWhatsAppChange(e.target.value)}
                          placeholder="0977 962 687"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Receiving Email (Client Messages)</label>
                        <input
                          type="email"
                          className="form-input"
                          value={config.brand.email}
                          onChange={(e) => updateBrand({ email: e.target.value })}
                          placeholder="yourstudio@gmail.com"
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">Studio Address</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.address}
                          onChange={(e) => updateBrand({ address: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Instagram Handle</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.instagram}
                          onChange={(e) => updateBrand({ instagram: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">About Studio Story (Our Craft Section)</label>
                      <textarea
                        rows={3}
                        className="form-textarea"
                        value={config.brand.aboutText || ''}
                        onChange={(e) => updateBrand({ aboutText: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card__head-row" style={{ alignItems: 'center', marginBottom: 12 }}>
                      <h4 className="admin-card__title" style={{ margin: 0 }}>
                        Studio Opening Hours
                      </h4>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={handleAddHoursRow}
                      >
                        <Plus size={14} /> Add Hours Row
                      </button>
                    </div>
                    <div className="admin-list">
                      {config.brand.hours.map((row, idx) => (
                        <div key={idx} className="admin-hours-edit-row">
                          <input
                            type="text"
                            className="form-input form-input--compact"
                            value={row.days}
                            onChange={(e) => handleUpdateHoursRow(idx, 'days', e.target.value)}
                            placeholder="Days (e.g., Tuesday – Friday)"
                          />
                          <input
                            type="text"
                            className="form-input form-input--compact"
                            value={row.time}
                            onChange={(e) => handleUpdateHoursRow(idx, 'time', e.target.value)}
                            placeholder="Hours (e.g., 08:30 – 18:30)"
                          />
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => handleRemoveHoursRow(idx)}
                            disabled={config.brand.hours.length <= 1}
                            aria-label="Remove hours row"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: BOOKINGS (SQLITE DATABASE) */}
              {activeTab === 'bookings' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        marginBottom: 14,
                      }}
                    >
                      <div>
                        <h4 className="admin-card__title" style={{ marginBottom: 4 }}>
                          Client Bookings Database
                        </h4>
                        <p className="admin-card__desc" style={{ marginBottom: 0 }}>
                          All appointments saved in SQLite across every client and device. Confirm,
                          complete, cancel, or message clients on WhatsApp.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={refreshBookings}
                        disabled={loadingBookings}
                      >
                        <RefreshCw size={14} /> {loadingBookings ? 'Refreshing…' : 'Refresh'}
                      </button>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                        gap: 10,
                        marginBottom: 16,
                      }}
                    >
                      {[
                        { label: 'Total', value: dbBookings.length, color: '#2b1e17' },
                        {
                          label: 'Pending',
                          value: dbBookings.filter((b) => b.status === 'pending').length,
                          color: '#974f2a',
                        },
                        {
                          label: 'Confirmed',
                          value: dbBookings.filter((b) => b.status === 'confirmed').length,
                          color: '#2f5e39',
                        },
                        {
                          label: 'Completed',
                          value: dbBookings.filter((b) => b.status === 'completed').length,
                          color: '#5c4b42',
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 12,
                            background: 'rgba(31,21,16,0.04)',
                            border: '1px solid rgba(31,21,16,0.08)',
                          }}
                        >
                          <div style={{ fontSize: '0.72rem', color: '#7a685d', fontWeight: 600 }}>
                            {stat.label}
                          </div>
                          <div
                            style={{
                              fontSize: '1.35rem',
                              fontWeight: 700,
                              color: stat.color,
                              fontFamily: 'var(--font-serif)',
                            }}
                          >
                            {stat.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 10,
                        marginBottom: 16,
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                          <button
                            key={status}
                            type="button"
                            className={`btn btn-sm ${
                              bookingStatusFilter === status ? 'btn-primary' : 'btn-outline'
                            }`}
                            style={{ textTransform: 'capitalize', padding: '6px 12px' }}
                            onClick={() => setBookingStatusFilter(status)}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                      <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
                        <Search
                          size={14}
                          style={{
                            position: 'absolute',
                            left: 11,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: '#8a776b',
                          }}
                        />
                        <input
                          type="text"
                          className="form-input"
                          style={{ paddingLeft: 32 }}
                          placeholder="Search ref, client, phone, style..."
                          value={bookingSearch}
                          onChange={(e) => setBookingSearch(e.target.value)}
                        />
                      </div>
                    </div>

                    {filteredBookings.length === 0 ? (
                      <div
                        style={{
                          padding: '28px 16px',
                          textAlign: 'center',
                          borderRadius: 12,
                          border: '1px dashed rgba(31,21,16,0.16)',
                          color: '#6e5c52',
                          fontSize: '0.9rem',
                        }}
                      >
                        {dbBookings.length === 0
                          ? 'No appointments in the database yet. Bookings made on the site will appear here automatically.'
                          : 'No bookings match the selected filter or search query.'}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {filteredBookings.map((booking) => {
                          const waUrl = buildAdminClientWhatsAppUrl(booking);
                          const statusColors = {
                            pending: { bg: 'rgba(181,101,59,0.14)', color: '#974f2a' },
                            confirmed: { bg: 'rgba(61,107,71,0.14)', color: '#2f5e39' },
                            completed: { bg: 'rgba(31,21,16,0.1)', color: '#43342c' },
                            cancelled: { bg: 'rgba(168,50,38,0.12)', color: '#a83226' },
                          };
                          const st = statusColors[booking.status] || statusColors.pending;
                          return (
                            <div
                              key={booking.reference}
                              style={{
                                padding: 14,
                                borderRadius: 14,
                                border: '1px solid rgba(31,21,16,0.1)',
                                background: '#fff',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <strong style={{ color: '#974f2a', letterSpacing: '0.08em', fontSize: '0.8rem' }}>
                                    {booking.reference}
                                  </strong>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      textTransform: 'capitalize',
                                      padding: '2px 9px',
                                      borderRadius: 999,
                                      background: st.bg,
                                      color: st.color,
                                    }}
                                  >
                                    {booking.status || 'pending'}
                                  </span>
                                </div>
                                <span style={{ fontSize: '0.78rem', color: '#7a685d' }}>
                                  Booked{' '}
                                  {booking.createdAt
                                    ? new Date(booking.createdAt).toLocaleString()
                                    : ''}
                                </span>
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <div>
                                  <div
                                    style={{
                                      fontFamily: 'var(--font-serif)',
                                      fontSize: '1.15rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {booking.serviceName}{' '}
                                    {booking.length && booking.length !== 'Standard' && (
                                      <span style={{ fontWeight: 400, color: '#6e5c52', fontSize: '0.92rem' }}>
                                        ({booking.length})
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: '0.84rem', color: '#4f3f36', marginTop: 2 }}>
                                    <strong>{booking.clientName}</strong> · {booking.clientPhone}
                                    {booking.clientEmail ? ` · ${booking.clientEmail}` : ''}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#1f1510' }}>
                                    {formatPrice(booking.totalPrice)}
                                  </div>
                                  <div style={{ fontSize: '0.76rem', color: '#7a685d' }}>
                                    Retainer: {formatPrice(booking.depositDue)}
                                  </div>
                                </div>
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '6px 16px',
                                  fontSize: '0.82rem',
                                  color: '#5c4b42',
                                }}
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                  <Calendar size={13} /> {booking.dateLabel}
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                  <Clock size={13} /> {booking.timeSlot}
                                </span>
                                {booking.hairShade && booking.hairShade !== 'N/A' && (
                                  <span>Hair: {booking.hairShade}</span>
                                )}
                                {booking.nailShade && booking.nailShade !== 'N/A' && (
                                  <span>Nails: {booking.nailShade}</span>
                                )}
                                {booking.promoCode && (
                                  <span style={{ color: '#2f5e39', fontWeight: 600 }}>
                                    Promo: {booking.promoCode} ({booking.discountPercent}% OFF)
                                  </span>
                                )}
                              </div>

                              {Array.isArray(booking.addOns) && booking.addOns.length > 0 && (
                                <div style={{ fontSize: '0.8rem', color: '#7a685d' }}>
                                  Add-ons: {booking.addOns.join(', ')}
                                </div>
                              )}

                              {booking.notes && (
                                <div
                                  style={{
                                    fontSize: '0.8rem',
                                    color: '#5c4b42',
                                    background: 'rgba(31,21,16,0.03)',
                                    padding: '6px 10px',
                                    borderRadius: 8,
                                  }}
                                >
                                  Notes: {booking.notes}
                                </div>
                              )}

                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                  gap: 8,
                                  paddingTop: 8,
                                  borderTop: '1px solid rgba(31,21,16,0.08)',
                                }}
                              >
                                {booking.status !== 'confirmed' && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                                    onClick={() => handleBookingStatusChange(booking.reference, 'confirmed')}
                                  >
                                    <Check size={13} /> Confirm
                                  </button>
                                )}
                                {booking.status !== 'completed' && (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                                    onClick={() => handleBookingStatusChange(booking.reference, 'completed')}
                                  >
                                    Mark Completed
                                  </button>
                                )}
                                {booking.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                                    onClick={() => handleBookingStatusChange(booking.reference, 'cancelled')}
                                  >
                                    Cancel
                                  </button>
                                )}
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline btn-sm"
                                    style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                                  >
                                    <MessageCircle size={13} /> WhatsApp Client
                                  </a>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  style={{
                                    marginLeft: 'auto',
                                    padding: '5px 10px',
                                    fontSize: '0.78rem',
                                    color: '#a83226',
                                    borderColor: 'rgba(168,50,38,0.28)',
                                  }}
                                  onClick={() => handleDeleteAdminBooking(booking.reference)}
                                >
                                  <Trash2 size={13} /> Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: CURRENCY & PRICES */}
              {activeTab === 'currency' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <div className="admin-card__head-row">
                      <div>
                        <h4 className="admin-card__title">Active Currency</h4>
                        <p className="admin-card__desc">
                          Switch currency across the carousel, service menu, booking modal, and
                          WhatsApp orders.
                        </p>
                      </div>
                      <span className="admin-live-badge">Preview: {formatPrice(1200)}</span>
                    </div>

                    <div className="currency-preset-grid">
                      {CURRENCY_PRESETS.map((preset) => {
                        const active = config.currency.code === preset.code;
                        return (
                          <button
                            key={preset.code}
                            type="button"
                            className={`option-card ${active ? 'is-selected' : ''}`}
                            onClick={() => {
                              updateCurrency(preset);
                              showToast(`Currency changed to ${preset.code}`);
                            }}
                          >
                            <div className="option-card__title">{preset.code}</div>
                            <div className="option-card__note">{preset.label}</div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="form-row-2" style={{ marginTop: 18 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Custom Currency Symbol</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.currency.symbol}
                          onChange={(e) =>
                            updateCurrency({
                              code: e.target.value.toUpperCase() || 'CUSTOM',
                              symbol: e.target.value,
                            })
                          }
                          placeholder="e.g., ZMW, K, $, R"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Booking Retainer Deposit</label>
                        <input
                          type="number"
                          min="0"
                          className="form-input"
                          value={config.bookingDeposit}
                          onChange={(e) => updateBookingDeposit(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Add New Service Card</h4>
                    <form className="admin-upload-creator" onSubmit={handleAddService}>
                      <label className="admin-dropzone">
                        {newSvcImage ? (
                          <img src={newSvcImage} alt="New service preview" />
                        ) : (
                          <div className="admin-dropzone__placeholder">
                            <Upload size={18} />
                            <span>Card Photo</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const saved = await uploadImageFile(f, {
                                category: 'service',
                                maxDimension: 640,
                              });
                              setNewSvcImage(saved.url);
                              refreshStoredImages();
                              if (saved.persistedToDisk) {
                                showToast('Card photo saved to system folder!');
                              }
                            } catch {
                              showToast('Could not upload service card photo.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <div className="admin-upload-creator__fields">
                        <div className="form-row-2">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Service name (e.g., Butterfly Locs) *"
                            value={newSvcName}
                            onChange={(e) => setNewSvcName(e.target.value)}
                            required
                          />
                          <select
                            className="form-select"
                            value={newSvcCategory}
                            onChange={(e) => {
                              const cat = e.target.value;
                              setNewSvcCategory(cat);
                              const isBraided =
                                cat !== 'Nail Bar & Polish' && cat !== 'Scalp & Care';
                              setNewSvcHairIncluded(isBraided);
                              setNewSvcSupportsLength(isBraided);
                            }}
                          >
                            {CATEGORIES.filter((c) => c !== 'All Styles').map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="admin-inline-subrow">
                          <input
                            type="number"
                            min="0"
                            className="form-input"
                            placeholder={`Price (${config.currency.symbol}) *`}
                            value={newSvcPrice}
                            onChange={(e) => setNewSvcPrice(e.target.value)}
                            required
                          />
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Duration (e.g., 3.5 – 4 hrs)"
                            value={newSvcDuration}
                            onChange={(e) => setNewSvcDuration(e.target.value)}
                          />
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Badge (e.g., New / Popular)"
                            value={newSvcBadge}
                            onChange={(e) => setNewSvcBadge(e.target.value)}
                          />
                        </div>

                        <textarea
                          rows={2}
                          className="form-textarea"
                          placeholder="Service description shown on the card..."
                          value={newSvcDesc}
                          onChange={(e) => setNewSvcDesc(e.target.value)}
                        />

                        <div className="admin-checkbox-row">
                          <label className="admin-inline-check">
                            <input
                              type="checkbox"
                              checked={newSvcHairIncluded}
                              onChange={(e) => setNewSvcHairIncluded(e.target.checked)}
                            />
                            <span>Braiding Hair Included</span>
                          </label>
                          <label className="admin-inline-check">
                            <input
                              type="checkbox"
                              checked={newSvcSupportsLength}
                              onChange={(e) => setNewSvcSupportsLength(e.target.checked)}
                            />
                            <span>Allow Length Upgrades</span>
                          </label>
                          <button
                            type="submit"
                            className="btn btn-primary btn-sm"
                            style={{ marginLeft: 'auto' }}
                          >
                            <Plus size={15} /> Add Service Card
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">
                      Edit Menu Services, Prices &amp; Details ({config.services.length})
                    </h4>
                    <p className="admin-card__desc">
                      Edit prices right inline or click <strong>Edit Info</strong> on any service
                      to change its description, duration, category, badge, or options.
                    </p>
                    <div className="admin-list">
                      {config.services.map((svc) => {
                        const isExpanded = expandedServiceId === svc.id;
                        return (
                          <div key={svc.id} className="admin-service-card-wrap">
                            <div className="admin-service-row">
                              <label className="admin-thumb-upload" title="Click to change card photo">
                                <img src={svc.image} alt={svc.name} />
                                <span className="admin-thumb-upload__overlay">
                                  <Upload size={13} />
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    handleReplaceServiceImage(svc.id, e.target.files?.[0])
                                  }
                                />
                              </label>

                              <div className="admin-service-row__fields">
                                <input
                                  type="text"
                                  className="form-input form-input--compact"
                                  value={svc.name}
                                  onChange={(e) =>
                                    handleServicePriceChange(svc.id, 'name', e.target.value)
                                  }
                                />
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  <span className="admin-service-row__cat">
                                    {svc.category} · {svc.duration}
                                  </span>
                                  <label className="admin-change-photo-link">
                                    <Upload size={11} /> Change Photo
                                    <input
                                      type="file"
                                      accept="image/*"
                                      style={{ display: 'none' }}
                                      onChange={(e) =>
                                        handleReplaceServiceImage(svc.id, e.target.files?.[0])
                                      }
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="admin-edit-details-btn"
                                    onClick={() =>
                                      setExpandedServiceId(isExpanded ? null : svc.id)
                                    }
                                  >
                                    {isExpanded ? 'Hide Info' : 'Edit Info'}
                                  </button>
                                </div>
                              </div>

                              <div className="admin-price-input">
                                <span>{config.currency.symbol}</span>
                                <input
                                  type="number"
                                  min="0"
                                  className="form-input form-input--compact"
                                  value={svc.basePrice}
                                  onChange={(e) =>
                                    handleServicePriceChange(svc.id, 'basePrice', e.target.value)
                                  }
                                />
                              </div>

                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => handleDeleteService(svc.id)}
                                aria-label={`Delete ${svc.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>

                            {isExpanded && (
                              <div className="admin-service-details-panel">
                                <div className="admin-inline-subrow">
                                  <div>
                                    <label className="form-label">Category</label>
                                    <select
                                      className="form-select form-input--compact"
                                      value={svc.category}
                                      onChange={(e) =>
                                        handleServicePriceChange(svc.id, 'category', e.target.value)
                                      }
                                    >
                                      {CATEGORIES.filter((c) => c !== 'All Styles').map((cat) => (
                                        <option key={cat} value={cat}>
                                          {cat}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="form-label">Duration</label>
                                    <input
                                      type="text"
                                      className="form-input form-input--compact"
                                      value={svc.duration}
                                      onChange={(e) =>
                                        handleServicePriceChange(svc.id, 'duration', e.target.value)
                                      }
                                    />
                                  </div>
                                  <div>
                                    <label className="form-label">Badge (Optional)</label>
                                    <input
                                      type="text"
                                      className="form-input form-input--compact"
                                      placeholder="e.g., Signature"
                                      value={svc.badge || ''}
                                      onChange={(e) =>
                                        handleServicePriceChange(
                                          svc.id,
                                          'badge',
                                          e.target.value || null
                                        )
                                      }
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="form-label">Description</label>
                                  <textarea
                                    rows={2}
                                    className="form-textarea form-input--compact"
                                    value={svc.description}
                                    onChange={(e) =>
                                      handleServicePriceChange(
                                        svc.id,
                                        'description',
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="admin-checkbox-row">
                                  <label className="admin-inline-check">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(svc.hairIncluded)}
                                      onChange={(e) =>
                                        handleServicePriceChange(
                                          svc.id,
                                          'hairIncluded',
                                          e.target.checked
                                        )
                                      }
                                    />
                                    <span>Braiding Hair Included</span>
                                  </label>
                                  <label className="admin-inline-check">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(svc.supportsLength)}
                                      onChange={(e) =>
                                        handleServicePriceChange(
                                          svc.id,
                                          'supportsLength',
                                          e.target.checked
                                        )
                                      }
                                    />
                                    <span>Allow Length Upgrades</span>
                                  </label>
                                  <label className="admin-inline-check">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(svc.isNailService)}
                                      onChange={(e) =>
                                        handleServicePriceChange(
                                          svc.id,
                                          'isNailService',
                                          e.target.checked
                                        )
                                      }
                                    />
                                    <span>Nail Polish Service</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Braid Length Upgrade Prices</h4>
                    <div className="admin-list">
                      {config.lengthOptions.map((opt) => (
                        <div key={opt.id} className="admin-hours-edit-row">
                          <input
                            type="text"
                            className="form-input form-input--compact"
                            value={opt.label}
                            onChange={(e) =>
                              handleUpdateLengthOption(opt.id, 'label', e.target.value)
                            }
                          />
                          <div className="admin-price-input">
                            <span>+{config.currency.symbol}</span>
                            <input
                              type="number"
                              min="0"
                              className="form-input form-input--compact"
                              value={opt.priceDelta}
                              onChange={(e) =>
                                handleUpdateLengthOption(opt.id, 'priceDelta', e.target.value)
                              }
                            />
                          </div>
                          <span className="admin-service-row__cat" style={{ paddingRight: 4 }}>
                            {opt.priceDelta === 0 ? 'Base' : 'Upgrade'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">
                      Optional Booking Add-Ons ({config.addOns.length})
                    </h4>
                    <form
                      className="admin-client-add-form"
                      onSubmit={handleAddAddOn}
                      style={{ marginBottom: 12 }}
                    >
                      <input
                        type="text"
                        className="form-input form-input--compact"
                        placeholder="Add-on name (e.g., Extra Beads)"
                        value={newAddOnLabel}
                        onChange={(e) => setNewAddOnLabel(e.target.value)}
                        required
                      />
                      <input
                        type="text"
                        className="form-input form-input--compact"
                        placeholder="Short note"
                        value={newAddOnNote}
                        onChange={(e) => setNewAddOnNote(e.target.value)}
                      />
                      <input
                        type="number"
                        min="0"
                        className="form-input form-input--compact"
                        placeholder={`Price (${config.currency.symbol})`}
                        value={newAddOnPrice}
                        onChange={(e) => setNewAddOnPrice(e.target.value)}
                        required
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Plus size={14} /> Add
                      </button>
                    </form>

                    <div className="admin-list">
                      {config.addOns.map((addon) => (
                        <div key={addon.id} className="admin-hours-edit-row">
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <input
                              type="text"
                              className="form-input form-input--compact"
                              value={addon.label}
                              onChange={(e) =>
                                handleUpdateAddOn(addon.id, 'label', e.target.value)
                              }
                            />
                            <input
                              type="text"
                              className="form-input form-input--compact"
                              value={addon.note}
                              onChange={(e) =>
                                handleUpdateAddOn(addon.id, 'note', e.target.value)
                              }
                            />
                          </div>
                          <div className="admin-price-input">
                            <span>+{config.currency.symbol}</span>
                            <input
                              type="number"
                              min="0"
                              className="form-input form-input--compact"
                              value={addon.price}
                              onChange={(e) =>
                                handleUpdateAddOn(addon.id, 'price', e.target.value)
                              }
                            />
                          </div>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => handleDeleteAddOn(addon.id)}
                            aria-label={`Delete ${addon.label}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CAROUSEL, SERVICE CARDS & GALLERY IMAGES */}
              {activeTab === 'images' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <div className="admin-card__head-row">
                      <div>
                        <h4 className="admin-card__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <FolderOpen size={19} /> Persistent System Images Directory ({storedImages.length})
                        </h4>
                        <p className="admin-card__desc" style={{ marginBottom: 10 }}>
                          All uploaded photos are saved directly to your computer&apos;s storage
                          folder so they stay permanently across restarts and across all browsers.
                          You can also drop images directly into this folder.
                        </p>
                      </div>
                      <span className="admin-live-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <HardDrive size={13} /> Saved on Disk
                      </span>
                    </div>

                    {storedImagesDir && (
                      <div className="admin-storage-path-bar">
                        <code title={storedImagesDir}>{storedImagesDir}</code>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            navigator.clipboard?.writeText(storedImagesDir).catch(() => {});
                            showToast('Folder path copied!');
                          }}
                        >
                          <Copy size={13} /> Copy Path
                        </button>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12, marginBottom: storedImages.length > 0 ? 16 : 0 }}>
                      <label className="btn btn-accent btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={14} /> Upload Images to Folder
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: 'none' }}
                          onChange={handleDirectFolderUpload}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={refreshStoredImages}
                        disabled={loadingStoredImages}
                      >
                        <RefreshCw size={14} /> {loadingStoredImages ? 'Refreshing…' : 'Refresh Folder'}
                      </button>
                    </div>

                    {storedImages.length > 0 ? (
                      <div className="admin-lookbook-grid">
                        {storedImages.map((img) => (
                          <div key={img.filename} className="admin-lookbook-tile">
                            <img src={img.url} alt={img.filename} />
                            <div className="admin-lookbook-tile__bar">
                              <div style={{ minWidth: 0 }}>
                                <span style={{ display: 'block' }} title={img.filename}>
                                  {img.filename}
                                </span>
                                <small className="admin-storage-meta">{formatBytes(img.size)}</small>
                              </div>
                              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Copy image URL"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(img.url).catch(() => {});
                                    showToast(`Copied ${img.url}`);
                                  }}
                                  aria-label={`Copy URL for ${img.filename}`}
                                >
                                  <Copy size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn admin-icon-btn--danger"
                                  title="Delete file from system folder"
                                  onClick={() => handleDeleteStoredImage(img.filename)}
                                  aria-label={`Delete ${img.filename}`}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="admin-card__desc" style={{ marginTop: 12, marginBottom: 0 }}>
                        No custom images saved in the folder yet. Upload any logo, slide, service,
                        or lookbook photo below (or drop files directly into <code>storage/images</code>)
                        and they will appear here permanently.
                      </p>
                    )}
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">
                      Service Card Images ({config.services.length})
                    </h4>
                    <p className="admin-card__desc">
                      Upload a custom photo for any style card in your Crafted Styles &amp; Pricing
                      menu. Changes appear immediately.
                    </p>
                    <div className="admin-card-photo-grid">
                      {config.services.map((svc) => (
                        <div key={svc.id} className="admin-lookbook-tile">
                          <img src={svc.image} alt={svc.name} />
                          <div className="admin-service-tile__body">
                            <div className="admin-service-tile__cat">{svc.category}</div>
                            <div className="admin-service-tile__name" title={svc.name}>
                              {svc.name}
                            </div>
                            <label className="btn btn-outline btn-sm admin-upload-full-btn">
                              <Upload size={13} /> Upload Photo
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={(e) =>
                                  handleReplaceServiceImage(svc.id, e.target.files?.[0])
                                }
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Studio Sanctuary Photo (Our Craft)</h4>
                    <div className="admin-studio-photo-row">
                      <img
                        src={resolveAssetUrl(config.brand.studioImage || '/images/salon-interior.jpg')}
                        alt="Studio Sanctuary preview"
                        className="admin-studio-photo-preview"
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p className="admin-card__desc" style={{ margin: 0 }}>
                          Displayed in the dark “The Chama Standard” sanctuary section.
                        </p>
                        <label className="btn btn-accent btn-sm" style={{ cursor: 'pointer', alignSelf: 'flex-start' }}>
                          <Upload size={14} /> Replace Studio Photo
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => handleStudioImageUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Add New Landing Carousel Slide</h4>
                    <form onSubmit={handleAddSlide} className="admin-upload-creator">
                      <label className="admin-dropzone">
                        {newSlideImage ? (
                          <img src={newSlideImage} alt="New slide preview" />
                        ) : (
                          <div className="admin-dropzone__placeholder">
                            <Upload size={22} />
                            <span>Upload Photo</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const saved = await uploadImageFile(f, {
                                category: 'slide',
                                maxDimension: 1400,
                              });
                              setNewSlideImage(saved.url);
                              refreshStoredImages();
                              if (saved.persistedToDisk) {
                                showToast('Slide photo saved to system folder!');
                              }
                            } catch {
                              showToast('Could not upload slide photo.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <div className="admin-upload-creator__fields">
                        <div className="form-row-2">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Slide Title (e.g., Goddess Boho Braids)"
                            value={newSlideTitle}
                            onChange={(e) => setNewSlideTitle(e.target.value)}
                            required
                          />
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Category Badge"
                            value={newSlideCategory}
                            onChange={(e) => setNewSlideCategory(e.target.value)}
                          />
                        </div>
                        <div className="form-row-2">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Short description"
                            value={newSlideSubtitle}
                            onChange={(e) => setNewSlideSubtitle(e.target.value)}
                          />
                          <input
                            type="number"
                            min="0"
                            className="form-input"
                            placeholder={`Starting price (${config.currency.symbol})`}
                            value={newSlidePrice}
                            onChange={(e) => setNewSlidePrice(e.target.value)}
                          />
                        </div>
                        <button type="submit" className="btn btn-accent btn-sm">
                          <Plus size={15} /> Add Slide to Carousel
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">
                      Landing Carousel Slides ({config.carouselSlides.length})
                    </h4>
                    <div className="admin-list">
                      {config.carouselSlides.map((slide, idx) => (
                        <div key={slide.id} className="admin-slide-row">
                          <label className="admin-thumb-upload admin-thumb-upload--tall" title="Replace photo">
                            <img src={slide.image} alt={slide.title} />
                            <span className="admin-thumb-upload__overlay">
                              <Upload size={14} /> Replace
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) =>
                                handleReplaceSlideImage(slide.id, e.target.files?.[0])
                              }
                            />
                          </label>

                          <div className="admin-slide-row__inputs">
                            <input
                              type="text"
                              className="form-input form-input--compact"
                              value={slide.title}
                              onChange={(e) =>
                                handleUpdateSlideField(slide.id, 'title', e.target.value)
                              }
                              aria-label="Slide title"
                            />
                            <div className="form-row-2">
                              <input
                                type="text"
                                className="form-input form-input--compact"
                                value={slide.category}
                                onChange={(e) =>
                                  handleUpdateSlideField(slide.id, 'category', e.target.value)
                                }
                                aria-label="Slide category"
                              />
                              <input
                                type="number"
                                min="0"
                                className="form-input form-input--compact"
                                value={slide.priceAmount ?? 950}
                                onChange={(e) =>
                                  handleUpdateSlideField(
                                    slide.id,
                                    'priceAmount',
                                    Math.max(0, Number(e.target.value) || 0)
                                  )
                                }
                                aria-label="Slide starting price"
                              />
                            </div>
                          </div>

                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-icon-btn"
                              disabled={idx === 0}
                              onClick={() => handleMoveSlide(idx, -1)}
                              aria-label="Move slide up"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              disabled={idx === config.carouselSlides.length - 1}
                              onClick={() => handleMoveSlide(idx, 1)}
                              aria-label="Move slide down"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn admin-icon-btn--danger"
                              onClick={() => handleDeleteSlide(slide.id)}
                              aria-label="Delete slide"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Lookbook Gallery ({config.lookbookItems.length})</h4>

                    <form onSubmit={handleAddLookbookItem} className="admin-upload-creator" style={{ marginBottom: 18 }}>
                      <label className="admin-dropzone admin-dropzone--sm">
                        {newLookImage ? (
                          <img src={newLookImage} alt="New lookbook preview" />
                        ) : (
                          <div className="admin-dropzone__placeholder">
                            <Upload size={18} />
                            <span>Photo</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const saved = await uploadImageFile(f, {
                                category: 'lookbook',
                                maxDimension: 1200,
                              });
                              setNewLookImage(saved.url);
                              refreshStoredImages();
                              if (saved.persistedToDisk) {
                                showToast('Lookbook photo saved to system folder!');
                              }
                            } catch {
                              showToast('Could not upload lookbook photo.');
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <div className="admin-upload-creator__fields">
                        <div className="form-row-2">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Lookbook Title"
                            value={newLookTitle}
                            onChange={(e) => setNewLookTitle(e.target.value)}
                            required
                          />
                          <select
                            className="form-select"
                            value={newLookCategory}
                            onChange={(e) => setNewLookCategory(e.target.value)}
                          >
                            {CATEGORIES.filter((c) => c !== 'All Styles').map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Shade note (e.g., #1B / Copper Blend)"
                            value={newLookShade}
                            onChange={(e) => setNewLookShade(e.target.value)}
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Plus size={15} /> Add
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="admin-lookbook-grid">
                      {config.lookbookItems.map((item) => (
                        <div key={item.id} className="admin-lookbook-tile">
                          <img src={item.image} alt={item.title} />
                          <div className="admin-lookbook-tile__bar">
                            <span title={item.title}>{item.title}</span>
                            <div style={{ display: 'flex', gap: 4 }}>
                              <label className="admin-icon-btn" title="Replace image" style={{ cursor: 'pointer' }}>
                                <Upload size={13} />
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    handleReplaceLookbookImage(item.id, e.target.files?.[0])
                                  }
                                />
                              </label>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => handleDeleteLookbookItem(item.id)}
                                aria-label={`Delete ${item.title}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: PROMOTIONS ALERT */}
              {activeTab === 'promos' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <div className="admin-card__head-row" style={{ alignItems: 'center' }}>
                      <div>
                        <h4 className="admin-card__title">Website Promotion Alert</h4>
                        <p className="admin-card__desc" style={{ marginBottom: 0 }}>
                          Displayed right below the landing carousel. Enable or disable it anytime
                          with one click—active discounts apply automatically at booking!
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <label className="admin-switch">
                          <input
                            type="checkbox"
                            checked={config.promo.enabled}
                            onChange={(e) => {
                              updatePromo({ enabled: e.target.checked });
                              showToast(
                                e.target.checked
                                  ? 'Promotion alert enabled!'
                                  : 'Promotion alert disabled.'
                              );
                            }}
                          />
                          <span className="admin-switch__track" />
                          <span className="admin-switch__label">
                            {config.promo.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </label>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            config.promo.enabled ? 'btn-outline' : 'btn-accent'
                          }`}
                          onClick={() => {
                            const nextState = !config.promo.enabled;
                            updatePromo({ enabled: nextState });
                            showToast(
                              nextState ? 'Promotion alert enabled!' : 'Promotion alert disabled.'
                            );
                          }}
                        >
                          {config.promo.enabled ? 'Disable Alert' : 'Enable Alert'}
                        </button>
                      </div>
                    </div>

                    {/* Live Preview Bar */}
                    <div style={{ marginTop: 18 }}>
                      <span className="form-label">Live Alert Preview</span>
                      <div
                        className={`promo-bar promo-bar--${config.promo.theme || 'noir'} promo-bar--preview`}
                      >
                        <div className="promo-bar__content">
                          {config.promo.badge && (
                            <span className="promo-bar__badge">
                              <Sparkles size={11} /> {config.promo.badge}
                            </span>
                          )}
                          <span className="promo-bar__text">
                            {config.promo.headline || 'Enter your promotion message below...'}
                          </span>
                          {config.promo.promoCode && (
                            <span className="promo-bar__code">{config.promo.promoCode}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Quick Templates</h4>
                    <div className="promo-template-row">
                      {PROMO_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            updatePromo(tpl.values);
                            showToast(`Applied "${tpl.label}" template!`);
                          }}
                        >
                          <Sparkles size={13} /> {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Customize Alert Details</h4>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">Event / Promo Badge</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., BLACK FRIDAY"
                          value={config.promo.badge}
                          onChange={(e) => updatePromo({ badge: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Valid Until / Urgency Note</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., Ends Nov 30"
                          value={config.promo.validUntil}
                          onChange={(e) => updatePromo({ validUntil: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Alert Headline Message</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g., Black Friday Special — 20% OFF all Knotless Braids & Gel Polish!"
                        value={config.promo.headline}
                        onChange={(e) => updatePromo({ headline: e.target.value })}
                      />
                    </div>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">Promo Code (Optional)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., CHAMA20"
                          value={config.promo.promoCode}
                          onChange={(e) =>
                            updatePromo({ promoCode: e.target.value.toUpperCase() })
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Auto Discount % (0 = announcement only)</label>
                        <input
                          type="number"
                          min="0"
                          max="90"
                          className="form-input"
                          value={config.promo.discountPercent}
                          onChange={(e) =>
                            updatePromo({
                              discountPercent: Math.min(90, Math.max(0, Number(e.target.value) || 0)),
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label className="form-label">Button Text</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., Claim Offer"
                          value={config.promo.ctaText}
                          onChange={(e) => updatePromo({ ctaText: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Also Show Welcome Popup Alert</label>
                        <label className="admin-switch" style={{ marginTop: 6 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(config.promo.showPopup)}
                            onChange={(e) => {
                              updatePromo({ showPopup: e.target.checked });
                              showToast(
                                e.target.checked
                                  ? 'Welcome promo popup enabled!'
                                  : 'Welcome promo popup disabled.'
                              );
                            }}
                          />
                          <span className="admin-switch__track" />
                          <span className="admin-switch__label">
                            {config.promo.showPopup ? 'Popup ON' : 'Top Bar Only'}
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <span className="form-label">Alert Color Theme</span>
                      <div className="promo-theme-grid">
                        {PROMO_THEMES.map((theme) => (
                          <button
                            key={theme.id}
                            type="button"
                            className={`option-card ${
                              config.promo.theme === theme.id ? 'is-selected' : ''
                            }`}
                            onClick={() => updatePromo({ theme: theme.id })}
                            style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                          >
                            <span
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background: theme.swatch,
                                flexShrink: 0,
                                border: '1px solid rgba(0,0,0,0.2)',
                              }}
                            />
                            <span className="option-card__title">{theme.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: EMAIL & WHATSAPP CLIENT NOTIFICATIONS */}
              {activeTab === 'notify' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <h4 className="admin-card__title">Where Client Messages Are Received</h4>
                    <p className="admin-card__desc">
                      Set your studio receiving email and WhatsApp number so client inquiries and
                      bookings go straight to you.
                    </p>
                    <div className="form-row-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Studio Receiving Email</label>
                        <input
                          type="email"
                          className="form-input"
                          value={config.brand.email}
                          onChange={(e) => updateBrand({ email: e.target.value })}
                          placeholder="owner@gmail.com"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Studio Receiving WhatsApp</label>
                        <input
                          type="text"
                          className="form-input"
                          value={config.brand.whatsappDisplay}
                          onChange={(e) => handleWhatsAppChange(e.target.value)}
                          placeholder="0977 962 687"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card__head-row">
                      <div>
                        <h4 className="admin-card__title">
                          Send Notification via Email or WhatsApp
                        </h4>
                        <p className="admin-card__desc">
                          Notify clients about Black Friday deals, appointment reminders, or new
                          styles via Email or WhatsApp.
                        </p>
                      </div>
                      <span className="admin-live-badge">
                        <Users size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px' }} />
                        {getTargetEmails().length} email · {getTargetWhatsAppClients().length} WhatsApp
                      </span>
                    </div>

                    <div className="promo-template-row" style={{ marginBottom: 18 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => applyEmailTemplate('promo')}
                      >
                        <Sparkles size={13} /> Use Active Promotion
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => applyEmailTemplate('reminder')}
                      >
                        Appointment Reminder
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => applyEmailTemplate('aftercare')}
                      >
                        Thank You &amp; Care Tips
                      </button>
                    </div>

                    <form onSubmit={handleSendClientEmail}>
                      <div className="form-row-2">
                        <div className="form-group">
                          <label className="form-label">
                            Direct Email(s) (Optional, comma-separated)
                          </label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., client@gmail.com"
                            value={extraRecipientEmail}
                            onChange={(e) => setExtraRecipientEmail(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">
                            Direct WhatsApp Number (Optional)
                          </label>
                          <input
                            type="tel"
                            className="form-input"
                            placeholder="e.g., 0977 123 456"
                            value={extraWhatsAppPhone}
                            onChange={(e) => setExtraWhatsAppPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Subject / Title *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Notification Message *</label>
                        <textarea
                          rows={5}
                          className="form-textarea"
                          value={emailBody}
                          onChange={(e) => setEmailBody(e.target.value)}
                          required
                        />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <button type="submit" className="btn btn-primary btn-sm">
                          <Send size={14} /> Send via Email ({getTargetEmails().length})
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={handleSendWhatsAppBlast}
                        >
                          <MessageCircle size={14} /> Send to Clients’ WhatsApp (
                          {getTargetWhatsAppClients().length})
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={handleCopyEmailBlast}
                        >
                          <Copy size={14} /> Copy Message
                        </button>
                      </div>

                      {waQueueOpen && getTargetWhatsAppClients().length > 1 && (
                        <div className="admin-wa-queue">
                          <div className="admin-wa-queue__head">
                            <strong>
                              Send to each selected client’s WhatsApp ({waSentIds.length}/
                              {getTargetWhatsAppClients().length} sent)
                            </strong>
                            <button
                              type="button"
                              className="admin-wa-queue__close"
                              onClick={() => setWaQueueOpen(false)}
                            >
                              Hide
                            </button>
                          </div>
                          <div className="admin-wa-queue__list">
                            {getTargetWhatsAppClients().map((target) => {
                              const alreadySent = waSentIds.includes(target.id);
                              return (
                                <button
                                  key={target.id}
                                  type="button"
                                  className={`admin-wa-queue__item ${
                                    alreadySent ? 'is-sent' : ''
                                  }`}
                                  onClick={() =>
                                    sendWhatsAppToTarget(target.phone, target.name, target.id)
                                  }
                                >
                                  <span>
                                    {target.name} <small>({target.phone})</small>
                                  </span>
                                  <span className="admin-wa-queue__status">
                                    {alreadySent ? (
                                      <>
                                        <Check size={13} /> Sent
                                      </>
                                    ) : (
                                      <>
                                        <MessageCircle size={13} /> Send Now
                                      </>
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </form>
                  </div>

                  <div className="admin-card">
                    <div className="admin-card__head-row" style={{ alignItems: 'center', marginBottom: 12 }}>
                      <h4 className="admin-card__title" style={{ margin: 0 }}>
                        Client Directory ({config.clients.length})
                      </h4>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedClientIds(config.clients.map((c) => c.id))}
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedClientIds([])}
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <form className="admin-client-add-form" onSubmit={handleAddManualClient}>
                      <input
                        type="text"
                        className="form-input form-input--compact"
                        placeholder="Client Name"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        required
                      />
                      <input
                        type="email"
                        className="form-input form-input--compact"
                        placeholder="Email (optional)"
                        value={newClientEmail}
                        onChange={(e) => setNewClientEmail(e.target.value)}
                      />
                      <input
                        type="tel"
                        className="form-input form-input--compact"
                        placeholder="WhatsApp (e.g. 0977...)"
                        value={newClientPhone}
                        onChange={(e) => setNewClientPhone(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Plus size={14} /> Add
                      </button>
                    </form>

                    <div className="admin-list" style={{ marginTop: 12 }}>
                      {config.clients.map((client) => {
                        const checked = selectedClientIds.includes(client.id);
                        return (
                          <div key={client.id} className="admin-client-row">
                            <label className="admin-client-check">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleClientSelection(client.id)}
                              />
                              <div>
                                <div className="admin-client-row__name">{client.name}</div>
                                <div className="admin-client-row__meta">
                                  {[client.email, client.phone, client.lastService]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </div>
                              </div>
                            </label>
                            <div className="admin-row-actions">
                              {client.phone && (
                                <button
                                  type="button"
                                  className="admin-wa-chip"
                                  onClick={() => sendWhatsAppToTarget(client.phone, client.name)}
                                  title={`Send composed message to ${client.name} on WhatsApp`}
                                >
                                  <MessageCircle size={13} /> WhatsApp
                                </button>
                              )}
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => {
                                  removeClient(client.id);
                                  setSelectedClientIds((prev) =>
                                    prev.filter((id) => id !== client.id)
                                  );
                                }}
                                aria-label={`Remove ${client.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {config.sentNotifications.length > 0 && (
                    <div className="admin-card">
                      <h4 className="admin-card__title">Recent Notifications Sent</h4>
                      <div className="admin-list">
                        {config.sentNotifications.map((entry) => (
                          <div key={entry.id} className="admin-sent-row">
                            <div>
                              <div className="admin-client-row__name">
                                <span className="admin-channel-pill">
                                  {entry.channel || 'Email'}
                                </span>{' '}
                                {entry.subject}
                              </div>
                              <div className="admin-client-row__meta">
                                Sent to {entry.recipientCount} client
                                {entry.recipientCount > 1 ? 's' : ''} ({entry.recipientsPreview})
                              </div>
                            </div>
                            <span className="admin-client-row__meta">
                              {new Date(entry.sentAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: SALON POLICIES */}
              {activeTab === 'policies' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <h4 className="admin-card__title">Add New Salon Policy / FAQ</h4>
                    <form onSubmit={handleAddPolicy}>
                      <div className="form-group">
                        <label className="form-label">Policy Heading / Question *</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., What is your cancellation or child guest policy?"
                          value={newPolicyQuestion}
                          onChange={(e) => setNewPolicyQuestion(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Policy Details / Answer *</label>
                        <textarea
                          rows={3}
                          className="form-textarea"
                          placeholder="Explain the rule clearly for your clients..."
                          value={newPolicyAnswer}
                          onChange={(e) => setNewPolicyAnswer(e.target.value)}
                          required
                        />
                      </div>
                      <button type="submit" className="btn btn-accent btn-sm">
                        <Plus size={15} /> Add Policy Rule
                      </button>
                    </form>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">
                      Edit Salon Policies ({config.policies.length})
                    </h4>
                    <p className="admin-card__desc">
                      Update, reorder, or remove any salon rule—changes appear live in the Policy
                      section.
                    </p>
                    <div className="admin-list">
                      {config.policies.map((pol, idx) => (
                        <div key={pol.id} className="admin-policy-item">
                          <div className="admin-policy-item__top">
                            <input
                              type="text"
                              className="form-input form-input--compact"
                              value={pol.question}
                              onChange={(e) =>
                                handleUpdatePolicyField(pol.id, 'question', e.target.value)
                              }
                              aria-label="Policy heading"
                            />
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                disabled={idx === 0}
                                onClick={() => handleMovePolicy(idx, -1)}
                                aria-label="Move policy up"
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn"
                                disabled={idx === config.policies.length - 1}
                                onClick={() => handleMovePolicy(idx, 1)}
                                aria-label="Move policy down"
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn admin-icon-btn--danger"
                                onClick={() => handleDeletePolicy(pol.id)}
                                aria-label="Delete policy"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={2}
                            className="form-textarea form-input--compact"
                            value={pol.answer}
                            onChange={(e) =>
                              handleUpdatePolicyField(pol.id, 'answer', e.target.value)
                            }
                            aria-label="Policy details"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Policy Side Note Card</h4>
                    <div className="form-group">
                      <label className="form-label">Note Title</label>
                      <input
                        type="text"
                        className="form-input"
                        value={config.policyNote.title}
                        onChange={(e) => updatePolicyNote({ title: e.target.value })}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Note Text</label>
                      <textarea
                        rows={2}
                        className="form-textarea"
                        value={config.policyNote.body}
                        onChange={(e) => updatePolicyNote({ body: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 7: ACCOUNT & SECURITY */}
              {activeTab === 'account' && (
                <div className="admin-section-stack">
                  <div className="admin-card">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <h4 className="admin-card__title" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Database size={16} /> SQLite Database Status
                      </h4>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={refreshDbStats}
                      >
                        <RefreshCw size={13} /> Refresh
                      </button>
                    </div>
                    {dbStats && dbStats.database ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p className="admin-card__desc" style={{ marginBottom: 0 }}>
                          Engine: <strong>{dbStats.database.engine}</strong> · File size:{' '}
                          <strong>{formatBytes(dbStats.database.dbSizeBytes)}</strong>
                        </p>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontFamily: 'monospace',
                            background: 'rgba(31,21,16,0.05)',
                            padding: '8px 10px',
                            borderRadius: 8,
                            wordBreak: 'break-all',
                            color: '#43342c',
                          }}
                        >
                          {dbStats.database.dbPath}
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                            gap: 8,
                          }}
                        >
                          {[
                            { label: 'Bookings', value: dbStats.database.counts?.bookings ?? 0 },
                            { label: 'Clients', value: dbStats.database.counts?.clients ?? 0 },
                            { label: 'Services', value: dbStats.database.counts?.services ?? 0 },
                            { label: 'Lookbook', value: dbStats.database.counts?.lookbookItems ?? 0 },
                            { label: 'Notifications', value: dbStats.database.counts?.notifications ?? 0 },
                            { label: 'Disk Images', value: dbStats.imageCount ?? 0 },
                          ].map((item) => (
                            <div
                              key={item.label}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 10,
                                background: 'rgba(31,21,16,0.035)',
                                border: '1px solid rgba(31,21,16,0.08)',
                              }}
                            >
                              <div style={{ fontSize: '0.72rem', color: '#7a685d' }}>{item.label}</div>
                              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1f1510' }}>
                                {item.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="admin-card__desc" style={{ marginBottom: 0 }}>
                        Connect to the Node server to view live SQLite database stats.
                      </p>
                    )}
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Update Admin Account Credentials</h4>
                    <form onSubmit={handleUpdateSecurity}>
                      <div className="form-group">
                        <label className="form-label">Admin Username</label>
                        <input
                          type="text"
                          className="form-input"
                          value={newAdminUsername}
                          onChange={(e) => setNewAdminUsername(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Current Password *</label>
                        <input
                          type="password"
                          className="form-input"
                          value={currentPwd}
                          onChange={(e) => setCurrentPwd(e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-row-2">
                        <div className="form-group">
                          <label className="form-label">New Password (Optional)</label>
                          <input
                            type="password"
                            className="form-input"
                            placeholder="Min. 6 characters"
                            value={newPwd}
                            onChange={(e) => setNewPwd(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Confirm New Password</label>
                          <input
                            type="password"
                            className="form-input"
                            placeholder="Repeat new password"
                            value={confirmPwd}
                            onChange={(e) => setConfirmPwd(e.target.value)}
                          />
                        </div>
                      </div>

                      {securityMsg.text && (
                        <p
                          style={{
                            fontSize: '0.86rem',
                            color: securityMsg.type === 'ok' ? '#3d6b47' : '#a83226',
                            margin: '0 0 14px',
                          }}
                        >
                          {securityMsg.text}
                        </p>
                      )}

                      <button type="submit" className="btn btn-primary btn-sm">
                        Save Account Settings
                      </button>
                    </form>
                  </div>

                  <div className="admin-card">
                    <h4 className="admin-card__title">Reset Website Content</h4>
                    <p className="admin-card__desc">
                      Restore the original Chama’s Braids logo, ZMW currency, default carousel
                      photos, and menu prices.
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={handleFactoryReset}
                    >
                      <RotateCcw size={14} /> Restore Default Settings
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer admin-save-bar">
              <div className="admin-save-status">
                <Database size={15} />
                {saveError ? (
                  <span style={{ color: '#a83226', fontWeight: 600 }}>{saveError}</span>
                ) : isSaving ? (
                  <span>Writing changes to SQLite database…</span>
                ) : hasUnsavedChanges ? (
                  <span style={{ color: '#974f2a', fontWeight: 600 }}>
                    You have unsaved changes — click &ldquo;Save to Database&rdquo; to commit.
                  </span>
                ) : lastSavedAt ? (
                  <span style={{ color: '#2f5e39', fontWeight: 500 }}>
                    Saved to SQLite database at {new Date(lastSavedAt).toLocaleTimeString()}
                  </span>
                ) : (
                  <span>Connected to SQLite database (storage/salon.db)</span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={onClose}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSaveToDatabase}
                  disabled={isSaving}
                >
                  <Save size={14} /> {isSaving ? 'Saving to Database…' : 'Save to Database'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
