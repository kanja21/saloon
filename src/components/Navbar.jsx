import React, { useEffect, useState } from 'react';
import { Calendar, Lock, Menu, MessageCircle, Sparkles, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useStudio } from '../context/StudioContext';

const NAV_ITEMS = [
  { id: 'services', label: 'Styles & Menu', href: '#services' },
  { id: 'lookbook', label: 'Lookbook', href: '#lookbook' },
  { id: 'experience', label: 'Our Craft', href: '#experience' },
  { id: 'policies', label: 'Policy', href: '#policies' },
  { id: 'contact', label: 'Visit Us', href: '#contact' },
];

export default function Navbar({ onOpenBooking, bookingsCount, onOpenMyBookings, onOpenAdmin }) {
  const { config } = useStudio();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');

  const cleanWa = (config.brand.whatsappNumber || '260977962687').replace(/[^\d]/g, '');
  const waQuickUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hello ${config.brand.name}! I would like to inquire about booking an appointment.`
  )}`;

  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const isScrolled = window.scrollY > 18;
        setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));
        if (window.scrollY < 160) {
          setActiveSection((prev) => (prev === '' ? prev : ''));
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );

    for (const item of NAV_ITEMS) {
      const el = document.getElementById(item.id);
      if (el) sectionObserver.observe(el);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      sectionObserver.disconnect();
    };
  }, []);

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="container nav-inner">
        <a href="#top" className="brand-link" aria-label={`${config.brand.name} Home`}>
          <BrandLogo variant="light" />
        </a>

        <nav className="nav-pill-bar" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`nav-pill-link ${activeSection === item.id ? 'is-active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <a
            href={waQuickUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-icon-circle nav-icon-circle--wa"
            title={`WhatsApp ${config.brand.whatsappDisplay}`}
            aria-label="Chat on WhatsApp"
          >
            <MessageCircle size={17} />
          </a>

          <button
            type="button"
            className="nav-icon-circle"
            onClick={onOpenAdmin}
            title="Admin Portal"
            aria-label="Open Admin Account Portal"
          >
            <Lock size={15} />
          </button>

          {bookingsCount > 0 && (
            <button
              type="button"
              className="bookings-pill"
              onClick={onOpenMyBookings}
              aria-label={`View your ${bookingsCount} saved appointments`}
            >
              <Calendar size={14} />
              <span>Visits</span>
              <span className="bookings-pill__count">{bookingsCount}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-nav-book"
            onClick={() => onOpenBooking(null)}
          >
            <Sparkles size={14} />
            <span>Book Now</span>
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className="site-header__gold-line" aria-hidden="true">
        <div className="site-header__scroll-progress" />
      </div>

      <div className={`mobile-drawer ${mobileOpen ? 'is-open' : ''}`}>
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className={activeSection === item.id ? 'is-active' : ''}
            onClick={() => setMobileOpen(false)}
          >
            {item.label}
          </a>
        ))}

        <div className="mobile-drawer__actions">
          <a
            href={waQuickUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-light btn-sm"
            onClick={() => setMobileOpen(false)}
          >
            <MessageCircle size={15} /> WhatsApp ({config.brand.whatsappDisplay})
          </a>
          <button
            type="button"
            className="btn btn-outline-light btn-sm"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
          >
            <Lock size={14} /> Admin Portal
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => {
              setMobileOpen(false);
              onOpenBooking(null);
            }}
          >
            <Sparkles size={15} /> Book Appointment
          </button>
        </div>
      </div>
    </header>
  );
}
