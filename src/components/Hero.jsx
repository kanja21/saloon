import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

const AUTOPLAY_MS = 4500;

export default function Hero({ onOpenBooking }) {
  const { config, formatPrice } = useStudio();
  const slides = config.carouselSlides;
  const n = slides.length;
  const extendedSlides = useMemo(() => [...slides, ...slides, ...slides], [slides]);

  const [trackIndex, setTrackIndex] = useState(n);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const trackRef = useRef(null);
  const touchStartX = useRef(null);

  // Keep trackIndex safely inside range when admin adds or deletes slides
  useEffect(() => {
    setIsTransitioning(false);
    setTrackIndex(n);
  }, [n]);

  const activeSlideIndex = n > 0 ? ((trackIndex % n) + n) % n : 0;

  const goNext = useCallback(() => {
    if (n <= 1) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => (prev >= 2 * n + Math.max(1, n - 2) ? n + 1 : prev + 1));
  }, [n]);

  const goPrev = useCallback(() => {
    if (n <= 1) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => (prev <= 1 ? 2 * n - 1 : prev - 1));
  }, [n]);

  const goToLogicalSlide = (logicalIdx) => {
    setIsTransitioning(true);
    setTrackIndex(n + logicalIdx);
  };

  const handleTrackTransitionEnd = (e) => {
    if (e.target !== trackRef.current || e.propertyName !== 'transform' || n <= 1) return;
    if (trackIndex >= 2 * n) {
      setIsTransitioning(false);
      setTrackIndex(trackIndex - n);
    } else if (trackIndex < n) {
      setIsTransitioning(false);
      setTrackIndex(trackIndex + n);
    }
  };

  useEffect(() => {
    if (isPaused || isHovered || n <= 1) return undefined;
    const timer = window.setInterval(goNext, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, isHovered, goNext, n]);

  const handleBookSlide = (serviceId) => {
    const matched = serviceId ? config.services.find((s) => s.id === serviceId) || null : null;
    onOpenBooking(matched);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <>
      <section
        id="top"
        className="runway-hero"
        aria-roledescription="carousel"
        aria-label={`${config.brand.name} real client showcase`}
      >
        <div className="container runway-hero__top">
          <div className="runway-hero__headline">
            <span className="eyebrow eyebrow--light">
              {config.brand.name} · Lusaka {config.brand.subLabel}
            </span>
            <h1 className="display-title display-title--light runway-hero__title">
              Real crowns, <em>luxury</em> braiding &amp; gel nails.
            </h1>
          </div>

          <div className="runway-hero__actions">
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => onOpenBooking(null)}
            >
              Book Your Chair
              <ArrowRight size={17} />
            </button>
            <a href="#services" className="btn btn-outline-light">
              View {config.currency.code} Menu
            </a>
          </div>
        </div>

        <div
          className="runway-viewport"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            ref={trackRef}
            className={`runway-track ${isTransitioning ? 'is-animated' : ''}`}
            style={{
              transform: `translate3d(calc(-${trackIndex} * (var(--slide-w) + var(--slide-gap))), 0, 0)`,
            }}
            onTransitionEnd={handleTrackTransitionEnd}
          >
            {extendedSlides.map((slide, idx) => {
              const isCenter = idx === trackIndex;
              return (
                <article
                  key={`${slide.id}-${idx}`}
                  className={`runway-card ${isCenter ? 'is-center' : ''}`}
                  onClick={() => {
                    if (!isCenter) {
                      setIsTransitioning(true);
                      setTrackIndex(idx);
                    }
                  }}
                >
                  <img
                    src={slide.image}
                    alt={slide.alt || slide.title}
                    className="runway-card__img"
                    width={370}
                    height={470}
                    loading={isCenter ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={isCenter ? 'high' : 'low'}
                  />
                  <div className="runway-card__vignette" />

                  <div className="runway-card__top-badge">
                    <span className="runway-card__num">{slide.number}</span>
                    <span>{slide.category}</span>
                  </div>

                  <div className="runway-card__caption">
                    <div className="runway-card__price-tag">
                      <Sparkles size={12} /> Starting at {formatPrice(slide.priceAmount ?? 950)}
                    </div>
                    <h2 className="runway-card__title">{slide.title}</h2>
                    <p className="runway-card__subtitle">{slide.subtitle}</p>

                    <div className="runway-card__footer">
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBookSlide(slide.serviceId);
                        }}
                      >
                        Book This Style <ArrowRight size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {n > 1 && (
            <>
              <button
                type="button"
                className="hero-arrow hero-arrow--prev"
                onClick={goPrev}
                aria-label="Previous client photo"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                className="hero-arrow hero-arrow--next"
                onClick={goNext}
                aria-label="Next client photo"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>

        <div className="container runway-controls">
          <div
            className="hero-thumbs"
            style={{ gridTemplateColumns: `repeat(${Math.min(n, 6)}, minmax(0, 1fr))` }}
            role="tablist"
            aria-label="Select featured style"
          >
            {slides.map((slide, idx) => {
              const active = idx === activeSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`hero-thumb-tab ${active ? 'is-active' : ''}`}
                  onClick={() => goToLogicalSlide(idx)}
                >
                  <span className="hero-thumb-tab__bar">
                    <span
                      key={active ? `active-${trackIndex}` : slide.id}
                      className={`hero-thumb-tab__fill ${
                        active && !isPaused && !isHovered ? 'is-animating' : ''
                      } ${active && (isPaused || isHovered) ? 'is-held' : ''}`}
                      style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                    />
                  </span>
                  <span className="hero-thumb-tab__text">
                    <strong>{slide.number}</strong> {slide.shortLabel || slide.title}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="hero-play-toggle"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? 'Resume automatic slideshow' : 'Pause automatic slideshow'}
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
            <span>{isPaused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      </section>

      <div className="ribbon" aria-label="Salon highlights">
        <div className="container ribbon-track" data-reveal="fade-y">
          <span className="ribbon-item">
            <span className="ribbon-dot" /> 100% Braiding Hair Included
          </span>
          <span className="ribbon-item">
            <span className="ribbon-dot" /> Tension-Free Knotless
          </span>
          <span className="ribbon-item">
            <span className="ribbon-dot" /> Boho &amp; French Curls
          </span>
          <span className="ribbon-item">
            <span className="ribbon-dot" /> Gel Polish &amp; BIAB Nail Bar
          </span>
          <span className="ribbon-item">
            <span className="ribbon-dot" /> 4.9★ Rated Lusaka Studio
          </span>
        </div>
      </div>
    </>
  );
}
