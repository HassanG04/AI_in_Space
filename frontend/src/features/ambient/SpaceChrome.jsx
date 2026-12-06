import { useEffect } from 'react';
import { useDarkTheme } from '../accessibility/useDarkTheme.js';
import { useReducedMotion } from '../accessibility/useReducedMotion.js';
import AmbientSky from './AmbientSky.jsx';
import { burstConfetti } from './confetti.js';

export default function SpaceChrome() {
  const dark = useDarkTheme();
  const reduced = useReducedMotion();

  useEffect(() => {
    function handlePress(event) {
      if (event.isTrusted === false || reduced) return;
      const target = event.target?.closest?.(
        'button:not([disabled]):not([data-no-confetti]), a.button:not([aria-disabled="true"]):not([data-no-confetti]), input[type="submit"]:not([disabled]), input[type="button"]:not([disabled])',
      );
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const hasCoords = event.clientX > 0 || event.clientY > 0;
      const x = hasCoords ? event.clientX : rect.left + rect.width / 2;
      const y = hasCoords ? event.clientY : rect.top + rect.height / 2;
      burstConfetti(x, y);
    }

    document.addEventListener('click', handlePress, true);
    return () => document.removeEventListener('click', handlePress, true);
  }, [reduced]);

  if (!dark) return null;
  return <AmbientSky scene="cosmos" />;
}
