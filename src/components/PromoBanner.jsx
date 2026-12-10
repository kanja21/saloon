import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Sparkles, Tag, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

export default function PromoBanner({ onClaimOffer }) {
  const { config } = useStudio();
  const { promo } = config;

  const [barDismissed, setBarDismissed] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  // Re-show banner/popup immediately if admin toggles promo or edits headline
  useEffect(() => {
    setBarDismissed(false);
    setPopupDismissed(false);
  }, [promo.enabled, promo.showPopup, promo.badge, promo.headline, promo.theme]);

  if (!promo?.enabled) return null;

  const handleCopyCode = () => {
    if (!promo.promoCode) return;
    navigator.clipboard?.writeText(promo.promoCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleClaim = () => {
    setPopupDismissed(true);
    onClaimOffer();
  };

  return (
    <>
      {!barDismissed && (
        <section
          className="promo-section"
          role="region"
          aria-label="Current studio promotion"
        >
          <div className="container">
            <div
              className={`promo-banner-card promo-bar--${promo.theme || 'noir'}`}
              data-reveal="zoom"
            >
              <div className="promo-banner-card__left">
                <div className="promo-banner-card__badges">
                  {promo.badge && (
                    <span className="promo-bar__badge">
                      <Sparkles size={11} /> {promo.badge}
                    </span>
                  )}
                  {promo.discountPercent > 0 && (
                    <span className="promo-banner-card__off">
                      {promo.discountPercent}% OFF
                    </span>
                  )}
                  {promo.validUntil && (
                    <span className="promo-bar__expiry">{promo.validUntil}</span>
                  )}
                </div>

                <h2 className="promo-banner-card__headline">{promo.headline}</h2>
              </div>

              <div className="promo-banner-card__right">
                {promo.promoCode && (
                  <button
                    type="button"
                    className="promo-bar__code promo-bar__code--lg"
                    onClick={handleCopyCode}
                    title="Copy promo code"
                  >
                    <Tag size={13} />
                    <span>{promo.promoCode}</span>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                )}

                <button
                  type="button"
                  className="promo-bar__cta promo-bar__cta--lg"
                  onClick={handleClaim}
                >
                  {promo.ctaText || 'Claim Offer'} <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  className="promo-bar__close"
                  onClick={() => setBarDismissed(true)}
                  aria-label="Dismiss promotion alert"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {promo.showPopup && !popupDismissed && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={promo.badge || 'Special Promotion'}
          onClick={() => setPopupDismissed(true)}
        >
          <div
            className={`promo-popup promo-popup--${promo.theme || 'noir'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="promo-popup__close"
              onClick={() => setPopupDismissed(true)}
              aria-label="Close promotion popup"
            >
              <X size={18} />
            </button>

            <span className="promo-popup__badge">
              <Sparkles size={13} /> {promo.badge || 'SPECIAL OFFER'}
            </span>

            {promo.discountPercent > 0 && (
              <div className="promo-popup__percent">{promo.discountPercent}% OFF</div>
            )}

            <h3 className="display-title promo-popup__title">{promo.headline}</h3>

            {promo.validUntil && (
              <p className="promo-popup__meta">{promo.validUntil}</p>
            )}

            {promo.promoCode && (
              <div className="promo-popup__code-box">
                <span>Use Code:</span>
                <strong>{promo.promoCode}</strong>
                <button
                  type="button"
                  className="promo-popup__copy"
                  onClick={handleCopyCode}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            )}

            <div className="promo-popup__actions">
              <button type="button" className="btn btn-accent" onClick={handleClaim}>
                {promo.ctaText || 'Claim Offer'} <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                onClick={() => setPopupDismissed(true)}
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
