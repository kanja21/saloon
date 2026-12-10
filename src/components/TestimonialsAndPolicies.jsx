import React, { useState } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { TESTIMONIALS } from '../data/salonData';
import { useStudio } from '../context/StudioContext';

export default function TestimonialsAndPolicies({ onOpenBooking }) {
  const { config } = useStudio();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <>
      <section className="section">
        <div className="container">
          <div className="section-header" data-reveal="fade-y">
            <div className="section-header__copy">
              <span className="eyebrow">Client Love</span>
              <h2 className="display-title section-title">
                Words from women in <em>our chair</em>
              </h2>
            </div>
          </div>

          <div className="testimonials-grid">
            {TESTIMONIALS.map((item, idx) => (
              <article
                key={item.id}
                className="testimonial-card"
                data-reveal="fade-y"
                data-reveal-delay={(idx % 3) * 100}
              >
                <div>
                  <div className="testimonial-stars" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} size={15} fill="currentColor" strokeWidth={1.5} />
                    ))}
                  </div>
                  <blockquote className="testimonial-quote" style={{ marginTop: 18 }}>
                    “{item.quote}”
                  </blockquote>
                </div>

                <div className="testimonial-author">
                  <div className="testimonial-author__name">{item.author}</div>
                  <div className="testimonial-author__service">{item.service}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="policies" className="section section--sand">
        <div className="container policy-grid">
          <div data-reveal="slide-right">
            <span className="eyebrow">Before You Visit</span>
            <h2 className="display-title section-title" style={{ marginTop: 14, marginBottom: 14 }}>
              Hair prep &amp; <em>salon</em> etiquette
            </h2>
            <p className="section-subtitle" style={{ lineHeight: 1.72 }}>
              Clear expectations help us give every guest our full, unhurried attention and ensure
              your braids stay fresh and lightweight for weeks.
            </p>

            <div className="policy-note-card" data-reveal="zoom" data-reveal-delay="120">
              <h4>{config.policyNote.title}</h4>
              <p>{config.policyNote.body}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenBooking(null)}
              >
                Start Your Booking
              </button>
            </div>
          </div>

          <div className="accordion">
            {config.policies.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.id || item.question}
                  className={`accordion-item ${isOpen ? 'is-open' : ''}`}
                  data-reveal="slide-left"
                  data-reveal-delay={idx * 70}
                >
                  <button
                    type="button"
                    className="accordion-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  >
                    <span className="accordion-trigger__text">{item.question}</span>
                    <ChevronDown size={20} className="accordion-icon" />
                  </button>
                  {isOpen && <div className="accordion-body">{item.answer}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
