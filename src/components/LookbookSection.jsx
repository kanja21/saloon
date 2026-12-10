import React, { useState } from 'react';
import { ArrowUpRight, Clock, Palette, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

export default function LookbookSection({ onBookFromLookbook }) {
  const { config } = useStudio();
  const [selectedItem, setSelectedItem] = useState(null);

  const handleBookLook = (item) => {
    const matched =
      config.services.find((s) => s.category === item.category) || config.services[0];
    setSelectedItem(null);
    onBookFromLookbook(matched);
  };

  return (
    <section id="lookbook" className="section section--sand">
      <div className="container">
        <div className="section-header" data-reveal="fade-y">
          <div className="section-header__copy">
            <span className="eyebrow">Editorial Lookbook</span>
            <h2 className="display-title section-title">
              Precision parting, <em>glossy</em> finishes
            </h2>
            <p className="section-subtitle">
              A closer look at braids, twists, and gel nail polish artistry from the Chama’s
              Braids studio. Click any portrait to inspect shade notes and book the look.
            </p>
          </div>
          <a href="#services" className="btn btn-outline btn-sm">
            View Full Price Menu <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="lookbook-grid">
          {config.lookbookItems.map((item, idx) => (
            <div
              key={item.id}
              className="lookbook-card lookbook-card--span-4"
              data-reveal="zoom"
              data-reveal-delay={(idx % 3) * 90}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedItem(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedItem(item);
                }
              }}
              aria-label={`Inspect ${item.title}`}
            >
              <img src={item.image} alt={item.title} loading="lazy" decoding="async" />
              <div className="lookbook-card__overlay">
                <span className="lookbook-card__tag">{item.category}</span>
                <h3 className="lookbook-card__title">{item.title}</h3>
                <span className="lookbook-card__meta">
                  {item.shade} · {item.duration}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={() => setSelectedItem(null)}
        >
          <div className="lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-media">
              <img src={selectedItem.image} alt={selectedItem.title} />
            </div>
            <div className="lightbox-info">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <span className="eyebrow eyebrow--light">{selectedItem.category}</span>
                  <button
                    type="button"
                    className="modal-close"
                    style={{ color: '#f9f4ec', borderColor: 'rgba(249,244,236,0.28)' }}
                    onClick={() => setSelectedItem(null)}
                    aria-label="Close lookbook detail"
                  >
                    <X size={18} />
                  </button>
                </div>

                <h3
                  className="display-title display-title--light"
                  style={{ fontSize: '2.1rem', marginTop: 18, marginBottom: 14 }}
                >
                  {selectedItem.title}
                </h3>

                <p style={{ color: '#c9b9ad', fontSize: '0.94rem', lineHeight: 1.7, margin: 0 }}>
                  {selectedItem.caption}
                </p>

                <div
                  style={{
                    marginTop: 22,
                    paddingTop: 18,
                    borderTop: '1px solid rgba(249,244,236,0.14)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    fontSize: '0.86rem',
                    color: '#e8dcd2',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Palette size={15} color="#c89b5e" />
                    <span>Shade: {selectedItem.shade}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={15} color="#c89b5e" />
                    <span>Studio Time: {selectedItem.duration}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-accent"
                onClick={() => handleBookLook(selectedItem)}
              >
                Book This Look
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
