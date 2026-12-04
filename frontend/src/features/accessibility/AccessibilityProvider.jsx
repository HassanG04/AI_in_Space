import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityContext } from './context.js';
import { ambientMotionKey, defaultPreferences, preferenceKey, readAmbientMotion, readPreferences, validatePreferences } from './preferences.js';

const motionQuery = '(prefers-reduced-motion: reduce)';
const systemReducesMotion = () => window.matchMedia(motionQuery).matches;
function subscribeToMotion(callback) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

export default function AccessibilityProvider({ children }) {
  const [preferences, setPreferences] = useState(() => readPreferences(() => window.localStorage));
  const [ambientMotion, setAmbientMotion] = useState(() => readAmbientMotion(() => window.localStorage));
  const systemMotion = useSyncExternalStore(subscribeToMotion, systemReducesMotion);
  const reducedMotion = preferences.motion === 'reduced' || (preferences.motion === 'system' && systemMotion);
  const { high_contrast, text_scale, chart_palette } = preferences;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.highContrast = String(high_contrast);
    root.dataset.textScale = String(text_scale);
    root.dataset.reducedMotion = String(reducedMotion);
    root.dataset.chartPalette = chart_palette;
  }, [high_contrast, text_scale, reducedMotion, chart_palette]);

  useLayoutEffect(() => {
    try {
      window.localStorage.setItem(preferenceKey, JSON.stringify(preferences));
    } catch {
      // The preferences still apply when browser storage is unavailable.
    }
  }, [preferences]);

  useLayoutEffect(() => {
    try {
      window.localStorage.setItem(ambientMotionKey, ambientMotion ? 'enabled' : 'paused');
    } catch {
      // Local storage is optional for the control to work in this session.
    }
  }, [ambientMotion]);

  return (
    <AccessibilityContext.Provider value={{
      preferences, reducedMotion, systemMotion, ambientMotion, setAmbientMotion,
      update: (patch) => setPreferences((current) => validatePreferences({ ...current, ...patch })),
      restoreDefaults: () => { setPreferences(defaultPreferences); setAmbientMotion(true); },
    }}>
      {children}
    </AccessibilityContext.Provider>
  );
}
