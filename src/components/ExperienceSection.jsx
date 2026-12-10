import React from 'react';
import { PILLARS } from '../data/salonData';
import { useStudio } from '../context/StudioContext';
import { resolveAssetUrl } from '../utils/assetUrl';

export default function ExperienceSection({ onOpenBooking }) {
  const { config } = useStudio();

  return (
    <section id="experience" className="section section--espresso">
      <div className="container">
        <div className="experience-layout">
          <div data-reveal="slide-right">
            <span className="eyebrow eyebrow--light">The Chama Standard</span>
            <h2
              className="display-title display-title--light section-title"
              style={{ marginTop: 14, marginBottom: 18 }}
            >
              A quiet sanctuary for <em>healthy</em> protective styling.
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 28, lineHeight: 1.75 }}>
              {config.brand.aboutText}
            </p>

            <div className="experience-image-wrap" data-reveal="zoom" data-reveal-delay="100">
              <img
                src={resolveAssetUrl(config.brand.studioImage || '/images/salon-interior.jpg')}
                alt={`Inside ${config.brand.name} studio`}
                loading="lazy"
                decoding="async"
                className="experience-image-parallax"
                data-parallax="0.22"
              />
            </div>

            <div style={{ marginTop: 26 }}>
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={() => onOpenBooking(null)}
              >
                Schedule a Private Chair
              </button>
            </div>
          </div>

          <div className="pillars-grid">
            {PILLARS.map((pillar, idx) => (
              <div
                key={pillar.number}
                className="pillar-card"
                data-reveal="slide-left"
                data-reveal-delay={idx * 90}
              >
                <div className="pillar-card__num">{pillar.number}</div>
                <h3 className="pillar-card__title">{pillar.title}</h3>
                <p className="pillar-card__desc">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
