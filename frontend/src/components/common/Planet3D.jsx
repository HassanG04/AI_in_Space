import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../features/accessibility/useReducedMotion.js';
import { createPlanetRenderer } from './planetShader.js';
import './planet3d.css';

const speeds = {
  exoplanet: 0.34,
  earth: 0.3,
  moon: 0.24,
  amber: 0.38,
};

export default function Planet3D({ preset = 'exoplanet', orb = false, portal = false, label }) {
  const canvasRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const renderer = createPlanetRenderer(canvas, preset, { orb });
    let frameId = 0;
    let visible = true;
    let spin = preset === 'earth' ? 1.15 : preset === 'moon' ? 2.1 : 0.45;
    let lastTime = performance.now();
    const speed = speeds[preset] ?? 0.34;

    function syncSize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const minW = orb ? 160 : 240;
      const minH = orb ? 160 : 120;
      const targetW = Math.max(minW, Math.round(rect.width * dpr));
      const targetH = Math.max(minH, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }

    function draw(now) {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      if (!reducedMotion) spin += dt * speed;
      syncSize();
      renderer.render(spin);
      if (visible && !document.hidden && !reducedMotion) {
        frameId = window.requestAnimationFrame(draw);
      } else {
        frameId = 0;
      }
    }

    function sync() {
      if (visible && !document.hidden && !reducedMotion && !frameId) {
        lastTime = performance.now();
        frameId = window.requestAnimationFrame(draw);
      } else if ((!visible || document.hidden || reducedMotion) && frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    syncSize();
    renderer.render(spin);

    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          sync();
        })
      : null;
    observer?.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('resize', syncSize);
    if (!reducedMotion) {
      frameId = window.requestAnimationFrame(draw);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', syncSize);
      renderer.destroy();
    };
  }, [orb, preset, reducedMotion]);

  const cls = [
    'planet3d-stage',
    orb && 'planet3d-stage--orb',
    portal && 'planet3d-stage--portal',
  ].filter(Boolean).join(' ');

  return (
    <div className={cls}>
      {!orb && <div className="planet3d-stars" aria-hidden="true" />}
      <canvas
        ref={canvasRef}
        className="planet3d-canvas"
        role={orb ? undefined : 'img'}
        aria-hidden={orb ? 'true' : undefined}
        aria-label={orb ? undefined : (label || (preset === 'earth' ? 'Interactive 3D rotating Earth globe' : 'Interactive 3D rotating planet'))}
      />
    </div>
  );
}
