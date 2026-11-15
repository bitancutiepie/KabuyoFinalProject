import { useEffect } from 'react';

/**
 * Re-integrates the authentic pointer-tracked glass refraction (spotlight)
 * and scroll reveals from public/js/glass-interactions.js
 */
export function useGlassInteractions() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('lg-js');

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      root.classList.add('lg-reduced');
      return;
    }

    // 1. Pointer-tracked glass refraction
    const handlePointerMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement)?.closest<HTMLElement>(
        '.car-card, .process-card, .lg-hero-card, .lg-sell-panel, .glass-spotlight-target, .inventory-card, .channel-panel, .bc-pass-card, .dossier, .lg-glass'
      );
      if (!target) return;

      if (!target.classList.contains('lg-spotlight')) {
        target.classList.add('lg-spotlight');
      }

      const rect = target.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      target.style.setProperty('--lg-mx', `${x.toFixed(2)}%`);
      target.style.setProperty('--lg-my', `${y.toFixed(2)}%`);
      target.style.setProperty('--lg-glow', '1');
    };

    const handlePointerLeave = (e: PointerEvent) => {
      const target = (e.target as HTMLElement)?.closest<HTMLElement>(
        '.car-card, .process-card, .lg-hero-card, .lg-sell-panel, .glass-spotlight-target, .inventory-card, .channel-panel, .bc-pass-card, .dossier, .lg-glass'
      );
      if (target) {
        target.style.setProperty('--lg-glow', '0');
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerout', handlePointerLeave, { passive: true });

    // 2. Scroll reveals for .lg-rise and .lg-reveal
    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              entry.target.classList.add('is-revealed');
            }
          });
        },
        { rootMargin: '0px 0px -40px 0px', threshold: 0.1 }
      );

      const refreshTargets = () => {
        document.querySelectorAll('.lg-rise, .lg-reveal').forEach((el) => {
          observer?.observe(el);
        });
      };

      refreshTargets();
      const interval = setInterval(refreshTargets, 1500);

      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerout', handlePointerLeave);
        observer?.disconnect();
        clearInterval(interval);
      };
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerout', handlePointerLeave);
    };
  }, []);
}

