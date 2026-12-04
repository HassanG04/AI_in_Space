import { useEffect } from 'react';
import { useAccessibility } from '../features/accessibility/context.js';

export function useSectionReveal(container) {
  const { reducedMotion } = useAccessibility();

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver !== 'function') return;
    const sections = container.current.querySelectorAll('[data-reveal]:not([data-revealed])');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.revealed = '';
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -32px 0px' });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [container, reducedMotion]);
}
