import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      className={`scroll-top-btn ${visible ? 'is-visible' : ''}`}
      onClick={handleClick}
      aria-label="Scroll back to top"
      title="Back to top"
    >
      <svg className="scroll-top-btn__ring" viewBox="0 0 44 44" aria-hidden="true">
        <circle className="scroll-top-btn__track" cx="22" cy="22" r="19" />
        <circle className="scroll-top-btn__progress" cx="22" cy="22" r="19" />
      </svg>
      <ArrowUp size={17} className="scroll-top-btn__icon" />
    </button>
  );
}
