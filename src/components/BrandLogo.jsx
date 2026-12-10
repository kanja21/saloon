import React from 'react';
import { useStudio } from '../context/StudioContext';

export default function BrandLogo({ variant = 'light', compact = false }) {
  const { config } = useStudio();
  const isDark = variant === 'dark';

  return (
    <span className={`brand-logo ${isDark ? 'brand-logo--dark' : ''}`}>
      <span className={`brand-logo__crest ${compact ? 'brand-logo__crest--compact' : ''}`}>
        <img
          src={config.brand.logoUrl}
          alt={`${config.brand.name} logo`}
          className="brand-logo__img"
          width={compact ? 38 : 46}
          height={compact ? 38 : 46}
          decoding="async"
        />
      </span>

      <span className="brand-mark">
        <span className="brand-mark__name">{config.brand.name}</span>
        <span className="brand-mark__sub">{config.brand.subLabel}</span>
      </span>
    </span>
  );
}
