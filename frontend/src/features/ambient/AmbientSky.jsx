import { useEffect, useRef } from 'react';
import { mountAmbientSky } from './ambientSky.js';
import './ambient.css';

const scenes = {
  landing: { shootingStar: true, density: 1.35 },
  saturn: { shootingStar: true, glow: '#4e719b' },
  hub: { glow: '#536f99', density: 1.4, radiusScale: 1.5, speedScale: 1.65, twinkleDepth: .25 },
};

export default function AmbientSky({ scene }) {
  const canvas = useRef(null);

  useEffect(() => {
    const field = mountAmbientSky(canvas.current, scenes[scene]);
    return () => field?.dispose();
  }, [scene]);

  return <canvas ref={canvas} className={`ambient-sky ambient-sky--${scene}`} aria-hidden="true" />;
}
