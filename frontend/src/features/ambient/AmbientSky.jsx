import { useEffect, useRef } from 'react';
import { useAccessibility } from '../accessibility/context.js';
import { mountAmbientSky } from './ambientSky.js';
import './ambient.css';

const scenes = {
  landing: { shootingStar: true, density: 1.35 },
  saturn: { glow: '#4e719b' },
  hub: { glow: '#536f99', density: 1.4, radiusScale: 1.5, speedScale: 1.65, twinkleDepth: .25 },
};

function SkyCanvas({ scene, enabled }) {
  const canvas = useRef(null);
  const sky = useRef(null);

  useEffect(() => {
    const field = mountAmbientSky(canvas.current, scenes[scene]);
    sky.current = field;
    return () => field?.dispose();
  }, [scene]);

  useEffect(() => { sky.current?.setEnabled(enabled); }, [enabled, scene]);

  return <canvas ref={canvas} className={`ambient-sky ambient-sky--${scene}`} aria-hidden="true" />;
}

export default function AmbientSky({ scene }) {
  const { ambientMotion, reducedMotion, preferences: { high_contrast } } = useAccessibility();
  if (reducedMotion || high_contrast) return null;
  return <SkyCanvas scene={scene} enabled={ambientMotion} />;
}
