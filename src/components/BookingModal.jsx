import React, { useMemo, useState } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, MessageCircle, X } from 'lucide-react';
import { NAIL_SHADES, TIME_SLOTS } from '../data/salonData';
import { useStudio } from '../context/StudioContext';

function getUpcomingOpenDates(count = 10) {
  const dates = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);

  while (dates.length < count) {
    const day = cursor.getDay();
    // Open Tue (2) through Sat (6)
    if (day >= 2 && day <= 6) {
      dates.push({
        iso: cursor.toISOString().split('T')[0],
        weekday: cursor.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: cursor.getDate(),
        month: cursor.toLocaleDateString('en-US', { month: 'short' }),
        fullLabel: cursor.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        }),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export default function BookingModal({ initialService, onClose, onConfirmBooking }) {
  const { config, formatPrice, buildWhatsAppOrderUrl, addClient } = useStudio();
  const openDates = useMemo(() => getUpcomingOpenDates(10), []);

  const [step, setStep] = useState(1);
  const [serviceId, setServiceId] = useState(initialService?.id || config.services[0]?.id || '');
  const [lengthId, setLengthId] = useState('mid-back');
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [selectedDate, setSelectedDate] = useState(openDates[0].iso);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [hairShade, setHairShade] = useState('Natural Espresso (#1B)');
  const [nailShade, setNailShade] = useState(NAIL_SHADES[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmedRecord, setConfirmedRecord] = useState(null);

  const selectedService = useMemo(
    () => config.services.find((s) => s.id === serviceId) || config.services[0],
    [config.services, serviceId]
  );

  const selectedLength = useMemo(
    () => config.lengthOptions.find((l) => l.id === lengthId) || config.lengthOptions[0],
    [config.lengthOptions, lengthId]
  );

  const toggleAddOn = (id) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addOnObjects = useMemo(
    () => config.addOns.filter((a) => selectedAddOns.includes(a.id)),
    [config.addOns, selectedAddOns]
  );

  const subtotalPrice = useMemo(() => {
    const lengthCost = selectedService.supportsLength ? selectedLength.priceDelta : 0;
    const addOnsCost = addOnObjects.reduce((sum, item) => sum + item.price, 0);
    return selectedService.basePrice + lengthCost + addOnsCost;
  }, [selectedService, selectedLength, addOnObjects]);

  const activePromo = config.promo?.enabled && config.promo?.discountPercent > 0 ? config.promo : null;
  const discountAmount = activePromo
    ? Math.round((subtotalPrice * activePromo.discountPercent) / 100)
    : 0;
  const totalPrice = Math.max(0, subtotalPrice - discountAmount);

  const selectedDateObj = openDates.find((d) => d.iso === selectedDate) || openDates[0];

  const hasNailPolish =
    selectedService.isNailService || selectedAddOns.includes('chairside-gel-polish');

  const buildClientReceiptWhatsAppUrl = (record) => {
    const digits = (record.clientPhone || '').replace(/[^\d]/g, '');
    const intl = digits.startsWith('0') && digits.length === 10 ? `260${digits.slice(1)}` : digits;
    if (!intl) return null;
    const msg = [
      `Hi ${record.clientName}, here is your ${config.brand.name} booking receipt:`,
      ``,
      `*Booking Ref:* ${record.reference}`,
      `*Service:* ${record.serviceName}${
        record.length && record.length !== 'Standard' ? ` (${record.length})` : ''
      }`,
      `*Date & Time:* ${record.dateLabel} at ${record.timeSlot}`,
      `*Estimated Total:* ${formatPrice(record.totalPrice)}`,
      `*Studio WhatsApp:* ${config.brand.whatsappDisplay}`,
    ].join('\n');
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) {
      setError('Please enter your name and phone or WhatsApp number to confirm.');
      return;
    }
    setError('');

    const reference = `CB-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      reference,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      category: selectedService.category,
      length: selectedService.supportsLength ? selectedLength.label : 'Standard',
      addOns: addOnObjects.map((a) => a.label),
      dateIso: selectedDate,
      dateLabel: selectedDateObj.fullLabel,
      timeSlot: selectedSlot,
      hairShade: selectedService.hairIncluded ? hairShade : 'N/A',
      nailShade: hasNailPolish ? nailShade : 'N/A',
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail.trim(),
      notes: notes.trim(),
      promoCode: activePromo?.promoCode || (activePromo ? activePromo.badge : ''),
      discountPercent: activePromo?.discountPercent || 0,
      totalPrice,
      depositDue: config.bookingDeposit,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    setConfirmedRecord(record);
    onConfirmBooking(record);
    addClient({
      name: record.clientName,
      email: record.clientEmail,
      phone: record.clientPhone,
      lastService: record.serviceName,
    });
    setStep(4);

    // Open WhatsApp directly to Chama's Braids (0977962687) with pre-filled booking details
    const whatsappUrl = buildWhatsAppOrderUrl(record);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Book an appointment at Chama's Braids"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              {config.brand.name}
            </span>
            <h3>{step === 4 ? 'Appointment Reserved' : 'Book Your Chair'}</h3>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close booking window"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body">
          {step < 4 && (
            <div className="step-indicator" aria-label="Booking progress">
              <span className={`step-chip ${step === 1 ? 'is-current' : 'is-complete'}`}>
                1. Style &amp; Add-ons
              </span>
              <span
                className={`step-chip ${
                  step === 2 ? 'is-current' : step > 2 ? 'is-complete' : ''
                }`}
              >
                2. Date &amp; Time
              </span>
              <span className={`step-chip ${step === 3 ? 'is-current' : ''}`}>
                3. Your Details
              </span>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="form-group">
                <label htmlFor="booking-service" className="form-label">
                  Choose Your Style
                </label>
                <select
                  id="booking-service"
                  className="form-select"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  {config.services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} — {formatPrice(service.basePrice)} ({service.duration})
                    </option>
                  ))}
                </select>
              </div>

              {selectedService.supportsLength && (
                <div className="form-group">
                  <span className="form-label">Select Braid Length</span>
                  <div className="option-grid">
                    {config.lengthOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`option-card ${lengthId === opt.id ? 'is-selected' : ''}`}
                        onClick={() => setLengthId(opt.id)}
                      >
                        <div className="option-card__title">{opt.label}</div>
                        <div className="option-card__note">
                          {opt.priceDelta > 0 ? `+${formatPrice(opt.priceDelta)}` : 'Standard included'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="form-group">
                <span className="form-label">Optional Enhancements</span>
                <div className="addon-list">
                  {config.addOns.map((addon) => {
                    const active = selectedAddOns.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        className={`option-card ${active ? 'is-selected' : ''}`}
                        onClick={() => toggleAddOn(addon.id)}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span className="option-card__title">{addon.label}</span>
                          <span
                            style={{
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              color: '#974f2a',
                            }}
                          >
                            +{formatPrice(addon.price)}
                          </span>
                        </div>
                        <div className="option-card__note">{addon.note}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="form-group">
                <span className="form-label">
                  <Calendar size={13} style={{ display: 'inline', marginRight: 6, verticalAlign: '-1px' }} />
                  Select an Open Studio Day (Tue – Sat)
                </span>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))',
                    gap: 10,
                  }}
                >
                  {openDates.map((dateItem) => (
                    <button
                      key={dateItem.iso}
                      type="button"
                      className={`option-card ${selectedDate === dateItem.iso ? 'is-selected' : ''}`}
                      onClick={() => setSelectedDate(dateItem.iso)}
                      style={{ textAlign: 'center', padding: '12px 8px' }}
                    >
                      <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#8a776b' }}>
                        {dateItem.weekday}
                      </div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 600 }}>
                        {dateItem.dayNum}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#5c4b42' }}>{dateItem.month}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">
                  <Clock size={13} style={{ display: 'inline', marginRight: 6, verticalAlign: '-1px' }} />
                  Choose Arrival Time
                </span>
                <div className="slot-grid">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`option-card ${selectedSlot === slot ? 'is-selected' : ''}`}
                      onClick={() => setSelectedSlot(slot)}
                      style={{ textAlign: 'center' }}
                    >
                      <div className="option-card__title">{slot}</div>
                    </button>
                  ))}
                </div>
              </div>

              {selectedService.hairIncluded && (
                <div className="form-group" style={{ marginBottom: hasNailPolish ? 20 : 0 }}>
                  <label htmlFor="hair-shade" className="form-label">
                    Included Braiding Hair Shade
                  </label>
                  <select
                    id="hair-shade"
                    className="form-select"
                    value={hairShade}
                    onChange={(e) => setHairShade(e.target.value)}
                  >
                    <option value="Natural Espresso (#1B)">Natural Espresso (#1B) — Most Popular</option>
                    <option value="Jet Black (#1)">Jet Black (#1)</option>
                    <option value="Dark Chocolate (#2)">Dark Chocolate (#2)</option>
                    <option value="Warm Chestnut (#4)">Warm Chestnut (#4)</option>
                    <option value="Honey Caramel Blend (#27 / #30)">Honey Caramel Blend (#27 / #30)</option>
                    <option value="Custom Blend (Describe in notes)">Custom Blend (Describe in notes)</option>
                  </select>
                </div>
              )}

              {hasNailPolish && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="nail-shade" className="form-label">
                    Preferred Nail Polish Shade
                  </label>
                  <select
                    id="nail-shade"
                    className="form-select"
                    value={nailShade}
                    onChange={(e) => setNailShade(e.target.value)}
                  >
                    {NAIL_SHADES.map((shade) => (
                      <option key={shade} value={shade}>
                        {shade}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <form id="booking-details-form" onSubmit={handleSubmit}>
              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="client-name" className="form-label">
                    Full Name *
                  </label>
                  <input
                    id="client-name"
                    type="text"
                    className="form-input"
                    placeholder="e.g., Mwamba Banda"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="client-phone" className="form-label">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="client-phone"
                    type="tel"
                    className="form-input"
                    placeholder="+260 97 ..."
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="client-email" className="form-label">
                  Email Address (Optional)
                </label>
                <input
                  id="client-email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="client-notes" className="form-label">
                  Hair Notes or Custom Color Request
                </label>
                <textarea
                  id="client-notes"
                  rows={3}
                  className="form-textarea"
                  placeholder="Let Chama know about sensitive edges, preferred parting shape (square/diamond), or inspiration details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {error && (
                <p style={{ color: '#a83226', fontSize: '0.86rem', margin: '0 0 14px' }}>{error}</p>
              )}

              <div className="booking-summary-box">
                <div className="booking-summary-row">
                  <span>
                    {selectedService.name}
                    {selectedService.supportsLength ? ` (${selectedLength.label})` : ''}
                  </span>
                  <span>
                    {formatPrice(
                      selectedService.basePrice +
                        (selectedService.supportsLength ? selectedLength.priceDelta : 0)
                    )}
                  </span>
                </div>
                {addOnObjects.map((item) => (
                  <div key={item.id} className="booking-summary-row">
                    <span>+ {item.label}</span>
                    <span>{formatPrice(item.price)}</span>
                  </div>
                ))}
                <div className="booking-summary-row">
                  <span>Appointment Slot</span>
                  <span>
                    {selectedDateObj.fullLabel} · {selectedSlot}
                  </span>
                </div>
                {activePromo && discountAmount > 0 && (
                  <div className="booking-summary-row" style={{ color: '#974f2a', fontWeight: 600 }}>
                    <span>
                      {activePromo.badge || 'Promo'} ({activePromo.discountPercent}% OFF
                      {activePromo.promoCode ? ` · ${activePromo.promoCode}` : ''})
                    </span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="booking-summary-row booking-summary-row--total">
                  <span>Estimated Total ({formatPrice(config.bookingDeposit)} retainer)</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
              </div>
            </form>
          )}

          {step === 4 && confirmedRecord && (
            <div className="confirmation-view">
              <div className="confirmation-badge">
                <Check size={28} />
              </div>
              <h4
                className="display-title"
                style={{ fontSize: '2rem', marginBottom: 6 }}
              >
                We can’t wait to welcome you, {confirmedRecord.clientName.split(' ')[0]}!
              </h4>
              <div className="confirmation-ref">REF: {confirmedRecord.reference}</div>
              <p style={{ color: '#5c4b42', fontSize: '0.92rem', maxWidth: 460, margin: '0 auto 22px' }}>
                Your order details have been prepared for WhatsApp to{' '}
                <strong>{config.brand.whatsappDisplay}</strong>. Click below if WhatsApp didn’t open
                automatically to send your booking directly to {config.brand.name}.
              </p>

              <div className="booking-summary-box" style={{ textAlign: 'left' }}>
                <div className="booking-summary-row">
                  <span>Style</span>
                  <strong>
                    {confirmedRecord.serviceName} ({confirmedRecord.length})
                  </strong>
                </div>
                <div className="booking-summary-row">
                  <span>Date &amp; Arrival</span>
                  <strong>
                    {confirmedRecord.dateLabel} at {confirmedRecord.timeSlot}
                  </strong>
                </div>
                {confirmedRecord.hairShade !== 'N/A' && (
                  <div className="booking-summary-row">
                    <span>Hair Shade</span>
                    <span>{confirmedRecord.hairShade}</span>
                  </div>
                )}
                {confirmedRecord.nailShade && confirmedRecord.nailShade !== 'N/A' && (
                  <div className="booking-summary-row">
                    <span>Nail Polish Shade</span>
                    <span>{confirmedRecord.nailShade}</span>
                  </div>
                )}
                <div className="booking-summary-row booking-summary-row--total">
                  <span>Estimated Total</span>
                  <span>{formatPrice(confirmedRecord.totalPrice)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          {step < 4 ? (
            <>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8a776b' }}>
                  Estimated Total
                </div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 600, lineHeight: 1.1 }}>
                  {formatPrice(totalPrice)}{' '}
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', fontWeight: 400, color: '#5c4b42' }}>
                    · {selectedService.duration}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                {step > 1 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    <ChevronLeft size={16} /> Back
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setStep((s) => s + 1)}
                  >
                    Continue <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="booking-details-form"
                    className="btn btn-accent btn-sm"
                  >
                    <MessageCircle size={15} /> Order via WhatsApp
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              {confirmedRecord && (
                <a
                  href={buildWhatsAppOrderUrl(confirmedRecord)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-accent"
                >
                  <MessageCircle size={17} /> Send Order to Studio ({config.brand.whatsappDisplay})
                </a>
              )}
              {confirmedRecord && buildClientReceiptWhatsAppUrl(confirmedRecord) && (
                <a
                  href={buildClientReceiptWhatsAppUrl(confirmedRecord)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <MessageCircle size={16} /> Send Receipt to Client ({confirmedRecord.clientPhone})
                </a>
              )}
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Return to Studio
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
