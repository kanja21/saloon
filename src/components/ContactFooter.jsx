import React, { useState } from 'react';
import { ArrowRight, Clock, Instagram, Lock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useStudio } from '../context/StudioContext';

export default function ContactFooter({ onOpenBooking, onOpenAdmin }) {
  const { config } = useStudio();
  const { brand } = config;
  const cleanWa = (brand.whatsappNumber || '260977962687').replace(/[^\d]/g, '');

  const [msgName, setMsgName] = useState('');
  const [msgText, setMsgText] = useState('');

  const handleSendToEmail = (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    const subject = `Website Inquiry from ${msgName.trim() || 'A Client'} — ${brand.name}`;
    const body = `Hello ${brand.name},\n\nName: ${msgName.trim() || 'Guest'}\n\nMessage:\n${msgText.trim()}`;
    window.location.href = `mailto:${encodeURIComponent(brand.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleSendToWhatsApp = () => {
    if (!msgText.trim()) return;
    const body = `Hello ${brand.name}! My name is ${msgName.trim() || 'a client'}.\n\n${msgText.trim()}`;
    window.open(
      `https://wa.me/${cleanWa}?text=${encodeURIComponent(body)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <>
      <section id="contact" className="section">
        <div className="container contact-grid">
          <div className="contact-card" data-reveal="slide-right">
            <div>
              <span className="eyebrow">Visit The Studio</span>
              <h2 className="display-title section-title" style={{ marginTop: 12, marginBottom: 24 }}>
                Find <em>{brand.name}</em>
              </h2>

              <div className="contact-list">
                <div className="contact-row">
                  <div className="contact-row__icon">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <div className="contact-row__label">Studio Address</div>
                    <div className="contact-row__value">{brand.address}</div>
                  </div>
                </div>

                <div className="contact-row">
                  <div className="contact-row__icon">
                    <Phone size={18} />
                  </div>
                  <div>
                    <div className="contact-row__label">Phone &amp; WhatsApp Orders</div>
                    <a
                      href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                        `Hello ${brand.name}! I would like to book an appointment.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-row__value"
                      style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}
                    >
                      {brand.phone} ({brand.whatsappDisplay})
                    </a>
                  </div>
                </div>

                <div className="contact-row">
                  <div className="contact-row__icon">
                    <Mail size={18} />
                  </div>
                  <div>
                    <div className="contact-row__label">Email</div>
                    <a
                      href={`mailto:${brand.email}`}
                      className="contact-row__value"
                      style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}
                    >
                      {brand.email}
                    </a>
                  </div>
                </div>

                <div className="contact-row">
                  <div className="contact-row__icon">
                    <Instagram size={18} />
                  </div>
                  <div>
                    <div className="contact-row__label">Instagram Lookbook</div>
                    <div className="contact-row__value">{brand.instagram}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="hours-list">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: '#8a776b',
                  marginBottom: 4,
                }}
              >
                <Clock size={14} /> Studio Hours
              </div>
              {brand.hours.map((entry) => (
                <div key={entry.days} className="hours-row">
                  <span className="hours-row__days">{entry.days}</span>
                  <span className="hours-row__time">{entry.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="cta-banner" data-reveal="slide-left" data-reveal-delay="100">
            <div>
              <span className="eyebrow eyebrow--light">Send Us a Direct Message</span>
              <h2
                className="display-title display-title--light"
                style={{ fontSize: 'clamp(2rem, 3.3vw, 2.75rem)', marginTop: 12, marginBottom: 12 }}
              >
                Have a question or <em>custom</em> style request?
              </h2>
              <p>
                Message {brand.name} directly via email ({brand.email}) or WhatsApp (
                {brand.whatsappDisplay}), or reserve your chair right away.
              </p>

              <form onSubmit={handleSendToEmail} className="contact-quick-form">
                <input
                  type="text"
                  className="contact-dark-input"
                  placeholder="Your Name"
                  value={msgName}
                  onChange={(e) => setMsgName(e.target.value)}
                />
                <textarea
                  rows={3}
                  className="contact-dark-input"
                  placeholder="Ask about a braid style, hair color, nail polish, or bridal booking..."
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button type="submit" className="btn btn-accent btn-sm">
                    <Send size={14} /> Send to Email
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-light btn-sm"
                    onClick={handleSendToWhatsApp}
                  >
                    <MessageCircle size={14} /> Send via WhatsApp
                  </button>
                </div>
              </form>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                paddingTop: 18,
                borderTop: '1px solid rgba(249, 244, 236, 0.14)',
                position: 'relative',
                zIndex: 1,
              }}
            >
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                onClick={() => onOpenBooking(null)}
              >
                Book Appointment Now <ArrowRight size={15} />
              </button>
              <a href="#services" className="btn btn-outline-light btn-sm">
                Browse Style Menu
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-inner" data-reveal="fade-y">
            <a href="#top" className="brand-link footer-brand" aria-label="Back to top">
              <BrandLogo variant="dark" />
            </a>

            <nav className="footer-links" aria-label="Footer">
              <a href="#services">Styles &amp; Menu</a>
              <a href="#lookbook">Lookbook</a>
              <a href="#experience">Our Craft</a>
              <a href="#policies">Salon Policy</a>
              <a href="#contact">Contact</a>
              <button
                type="button"
                className="footer-admin-link"
                onClick={onOpenAdmin}
              >
                <Lock size={13} /> Admin Login
              </button>
            </nav>
          </div>

          <div className="footer-bottom" data-reveal="fade-y" data-reveal-delay="80">
            <span>
              © {new Date().getFullYear()} {brand.name} {brand.subLabel}. All rights reserved.
            </span>
            <span>Tension-Free Braids · Gel Nail Polish Bar · Protective Styling</span>
          </div>
        </div>
      </footer>
    </>
  );
}
