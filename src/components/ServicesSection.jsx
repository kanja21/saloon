import React, { useState } from 'react';
import { Check, Clock, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/salonData';
import { useStudio } from '../context/StudioContext';

const SIGNATURE_POLISH_SWATCHES = [
  { name: 'Sheer Champagne', hex: '#E8D5C4' },
  { name: 'Terracotta Clay', hex: '#B5653B' },
  { name: 'Warm Caramel', hex: '#C68B59' },
  { name: 'Espresso Gloss', hex: '#38231B' },
  { name: 'Burgundy Velvet', hex: '#6B242E' },
  { name: 'Pearl Glaze', hex: '#F4ECE4' },
];

export default function ServicesSection({ onSelectService }) {
  const { config, hydrated, formatPrice } = useStudio();
  const [activeCategory, setActiveCategory] = useState('All Styles');

  const filteredServices =
    activeCategory === 'All Styles'
      ? config.services
      : config.services.filter((service) => service.category === activeCategory);

  return (
    <section id="services" className="section services-section">
      <div className="services-watermark" aria-hidden="true">
        <img
          src={config.brand.logoUrl}
          alt=""
          className="services-watermark__img services-watermark__img--primary"
          data-parallax="-0.55"
          loading="lazy"
          decoding="async"
        />
        <img
          src={config.brand.logoUrl}
          alt=""
          className="services-watermark__img services-watermark__img--secondary"
          data-parallax="0.45"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="container services-section__inner">
        <div className="section-header" data-reveal="fade-y">
          <div className="section-header__copy">
            <span className="eyebrow">Signature Menu</span>
            <h2 className="display-title section-title">
              Crafted styles &amp; <em>transparent</em> pricing
            </h2>
            <p className="section-subtitle">
              Every braided appointment includes washed, itch-free braiding hair in natural shades,
              and our curated nail bar offers long-wear gel polish, BIAB overlays, and chairside
              manicures while you braid.
            </p>
          </div>
        </div>

        <div
          className="filter-bar"
          role="tablist"
          aria-label="Filter salon services by category"
          data-reveal="fade-y"
          data-reveal-delay="80"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              className={`filter-pill ${activeCategory === category ? 'is-active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {activeCategory === 'Nail Bar & Polish' && (
          <div className="polish-palette-bar" aria-label="Curated Nail Polish Shades">
            <div className="polish-palette-bar__label">
              <Sparkles size={14} /> Signature Gel Polish Palette
            </div>
            <div className="polish-swatches">
              {SIGNATURE_POLISH_SWATCHES.map((swatch) => (
                <span key={swatch.name} className="polish-swatch">
                  <span
                    className="polish-swatch__dot"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  {swatch.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="services-grid">
          {filteredServices.map((service, idx) => (
            <article
              key={service.id}
              className="service-card"
              data-reveal="fade-y"
              data-reveal-delay={(idx % 3) * 80}
            >
              <div className="service-card__thumb">
                {hydrated && (
                  <img src={service.image} alt={service.name} loading="lazy" decoding="async" />
                )}
              </div>

              <div className="service-card__body">
                <div className="service-card__top">
                  <div>
                    <div className="service-card__category">{service.category}</div>
                    <h3 className="service-card__title">{service.name}</h3>
                  </div>
                  {service.badge && <span className="service-card__badge">{service.badge}</span>}
                </div>

                <p className="service-card__desc">{service.description}</p>

                <div className="service-card__meta">
                  <span className="service-card__meta-item">
                    <Clock size={14} /> {service.duration}
                  </span>
                  {service.hairIncluded ? (
                    <span className="service-card__meta-item">
                      <Check size={14} /> Hair Included
                    </span>
                  ) : service.isNailService ? (
                    <span className="service-card__meta-item">
                      <Sparkles size={14} /> Luxury Gel Polish &amp; Cuticle Care
                    </span>
                  ) : (
                    <span className="service-card__meta-item">
                      <Sparkles size={14} /> Botanical Products Included
                    </span>
                  )}
                </div>

                <div className="service-card__footer">
                  <div className="service-card__price">
                    <span className="service-card__price-label">Starting at</span>
                    <span className="service-card__price-value">
                      {formatPrice(service.basePrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onSelectService(service)}
                  >
                    Book Style
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
