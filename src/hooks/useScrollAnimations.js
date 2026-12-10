import { useEffect } from 'react';

/**
 * Zero-reflow bidirectional scroll animation engine:
 * - Reveals `[data-reveal]` elements when scrolling DOWN and replays smoothly
 *   from the opposite edge when scrolling back UP.
 * - NEVER calls `getBoundingClientRect()` synchronously on mount (uses
 *   IntersectionObserver's async rects exclusively), eliminating forced layouts.
 * - Uses `data-reveal-state` (never `classList`) so React re-renders never hide items.
 */
export function useScrollAnimations() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.setAttribute('data-reveal-state', 'visible');
        el.removeAttribute('data-reveal-side');
      });
      return undefined;
    }

    document.documentElement.classList.add('has-scroll-anim');

    let rafId = null;
    const observedReveal = new WeakSet();
    const observedParallax = new WeakSet();
    const activeParallaxNodes = new Set();

    const revealObserver = new IntersectionObserver(
      (entries) => {
        const viewportH = window.innerHeight || document.documentElement.clientHeight;
        for (const entry of entries) {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.setAttribute('data-reveal-state', 'visible');
          } else {
            const rect = entry.boundingClientRect;
            if (rect.top >= viewportH - 8) {
              el.setAttribute('data-reveal-side', 'bottom');
              el.removeAttribute('data-reveal-state');
            } else if (rect.bottom <= 8) {
              el.setAttribute('data-reveal-side', 'top');
              el.removeAttribute('data-reveal-state');
            }
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '-28px 0px -28px 0px',
      }
    );

    const parallaxObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeParallaxNodes.add(entry.target);
          } else {
            activeParallaxNodes.delete(entry.target);
          }
        }
      },
      { rootMargin: '160px 0px 160px 0px' }
    );

    const observeRevealEl = (el) => {
      if (!(el instanceof HTMLElement) || observedReveal.has(el)) return;
      observedReveal.add(el);

      const delay = el.getAttribute('data-reveal-delay');
      if (delay) {
        el.style.setProperty('--reveal-delay', `${delay}ms`);
      }

      // Observe without calling getBoundingClientRect() — zero forced layout!
      revealObserver.observe(el);
    };

    const observeParallaxEl = (el) => {
      if (!(el instanceof HTMLElement) || observedParallax.has(el)) return;
      observedParallax.add(el);
      parallaxObserver.observe(el);
    };

    const scanAndObserve = (root = document) => {
      if (root instanceof HTMLElement) {
        if (root.hasAttribute('data-reveal')) observeRevealEl(root);
        if (root.hasAttribute('data-parallax')) observeParallaxEl(root);
      }
      root.querySelectorAll?.('[data-reveal]').forEach(observeRevealEl);
      root.querySelectorAll?.('[data-parallax]').forEach(observeParallaxEl);
    };

    scanAndObserve(document);

    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            scanAndObserve(node);
          }
        }
      }
    });

    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const updateScrollEffects = () => {
      rafId = null;
      const scrollY = window.scrollY;
      const viewportH = window.innerHeight || 1;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportH);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

      document.documentElement.style.setProperty('--scroll-progress', progress.toFixed(4));

      if (activeParallaxNodes.size > 0) {
        const updates = [];
        for (const node of activeParallaxNodes) {
          const speed = parseFloat(node.getAttribute('data-parallax')) || 0;
          if (!speed) continue;
          const rect = node.getBoundingClientRect();
          const centerOffset = (rect.top + rect.height * 0.5 - viewportH * 0.5) / viewportH;
          const shiftPx = Math.max(-60, Math.min(60, centerOffset * speed * 90));
          updates.push([node, `${shiftPx.toFixed(2)}px`]);
        }
        for (const [node, value] of updates) {
          node.style.setProperty('--parallax-y', value);
        }
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollEffects);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Only compute scroll progress on load if page starts already scrolled down
    if (window.scrollY > 0) {
      onScroll();
    }

    return () => {
      revealObserver.disconnect();
      parallaxObserver.disconnect();
      mutationObserver.disconnect();
      activeParallaxNodes.clear();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('has-scroll-anim');
    };
  }, []);
}
