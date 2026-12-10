import React from 'react';
import { Calendar, Clock, MessageCircle, Trash2, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

const STATUS_STYLES = {
  pending: { label: 'Pending', bg: 'rgba(181, 101, 59, 0.14)', color: '#974f2a' },
  confirmed: { label: 'Confirmed', bg: 'rgba(61, 107, 71, 0.14)', color: '#2f5e39' },
  completed: { label: 'Completed', bg: 'rgba(31, 21, 16, 0.1)', color: '#43342c' },
  cancelled: { label: 'Cancelled', bg: 'rgba(168, 50, 38, 0.12)', color: '#a83226' },
};

export default function MyBookingsModal({ bookings, onClose, onRemoveBooking, onNewBooking }) {
  const { formatPrice, buildWhatsAppOrderUrl } = useStudio();
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Your saved salon appointments"
      onClick={onClose}
    >
      <div className="modal-panel" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              Synced with Studio Database
            </span>
            <h3>Your Studio Visits</h3>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close visits modal"
          >
            <X size={19} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {bookings.length === 0 ? (
            <p style={{ color: '#5c4b42', margin: '12px 0' }}>
              You have no upcoming appointments saved yet.
            </p>
          ) : (
            bookings.map((booking) => (
              <div key={booking.reference} className="saved-booking-item">
                <div className="saved-booking-top">
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        color: '#974f2a',
                      }}
                    >
                      {booking.reference}
                    </span>
                    {(() => {
                      const st = STATUS_STYLES[booking.status] || STATUS_STYLES.pending;
                      return (
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: st.bg,
                            color: st.color,
                          }}
                        >
                          {st.label}
                        </span>
                      );
                    })()}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveBooking(booking.reference)}
                    aria-label={`Cancel booking ${booking.reference}`}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#8a776b',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.78rem',
                    }}
                  >
                    <Trash2 size={14} /> Cancel
                  </button>
                </div>

                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 600 }}>
                  {booking.serviceName}{' '}
                  <span style={{ fontWeight: 400, fontSize: '1rem', color: '#5c4b42' }}>
                    ({booking.length})
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px 18px',
                    fontSize: '0.84rem',
                    color: '#5c4b42',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} /> {booking.dateLabel}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} /> {booking.timeSlot}
                  </span>
                </div>

                {booking.addOns.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: '#8a776b' }}>
                    Add-ons: {booking.addOns.join(', ')}
                  </div>
                )}

                <div
                  style={{
                    marginTop: 4,
                    paddingTop: 10,
                    borderTop: '1px solid rgba(31,21,16,0.1)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    fontSize: '0.86rem',
                  }}
                >
                  <span>
                    Booked for {booking.clientName} · <strong>Est. {formatPrice(booking.totalPrice)}</strong>
                  </span>
                  <a
                    href={buildWhatsAppOrderUrl(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 600,
                      color: '#974f2a',
                      fontSize: '0.82rem',
                    }}
                  >
                    <MessageCircle size={14} /> Send on WhatsApp
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              onClose();
              onNewBooking();
            }}
          >
            Book Another Visit
          </button>
        </div>
      </div>
    </div>
  );
}
