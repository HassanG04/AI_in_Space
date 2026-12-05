import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Pause, Play, Scan, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { renderGlobe } from './globe.js';
import { imagery } from './imagery.js';

export default function PlanetViewer({ body }) {
  const canvas = useRef(null);
  const dialog = useRef(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const motion = useRef({ yaw: 0, pitch: 0, paused });
  const image = imagery[body];
  const name = body === 'sun' ? 'The Sun' : 'Jupiter';

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setPaused(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    motion.current.paused = paused;
    motion.current.refresh?.();
  }, [paused]);
  useEffect(() => {
    if (!navigator.connection?.saveData) return renderGlobe(canvas.current, body, motion.current, setReady);
  }, [body]);

  function move(event) {
    if (paused || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    motion.current.yaw = .54 * ((event.clientX - box.left) / box.width - .5);
    motion.current.pitch = .28 * ((event.clientY - box.top) / box.height - .5);
  }

  return (
    <div className={`planet-view orbit-slide planet-view--${body}`}>
      <button type="button" className="planet-target" aria-haspopup="dialog"
        aria-label={`${name} Inspect observation`} onClick={() => dialog.current.showModal()}
        onPointerMove={move} onPointerLeave={() => { motion.current.yaw = 0; motion.current.pitch = 0; }}>
        <span className="planet-reticle" aria-hidden="true" />
        <span className="planet-orbit" aria-hidden="true" />
        <img className="planet-still" hidden={ready} src={image.src} alt="" width={image.width} height={image.height} />
        <canvas ref={canvas} className={ready ? 'planet-ready' : ''} aria-hidden="true" />
        <span className="planet-caption"><Scan size={17} aria-hidden="true" />{name} <span>Inspect observation</span><ArrowUpRight size={16} aria-hidden="true" /></span>
      </button>
      {ready && <button className="planet-play" type="button" aria-label={paused ? 'Play rotation' : 'Pause rotation'}
        onClick={() => setPaused(!paused)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>}
      <dialog ref={dialog} className="observation-dialog" aria-labelledby="observation-title">
        <form method="dialog"><button aria-label="Close observation"><X /></button></form>
        <img src={image.src} alt={image.alt} />
        <div>
          <p className="eyebrow">{image.kind}</p>
          <h2 id="observation-title">{image.title}</h2>
          <p>{body === 'sun'
            ? 'The bright regions in this extreme-ultraviolet view trace activity in the solar atmosphere. Gold is an assigned color for light our eyes cannot see.'
            : 'Sunlight catches the bands and swirling clouds on Jupiter. The curved boundary between day and night shows how the viewing angle shapes what JunoCam can see.'}</p>
          <a className="image-credit" href={image.source}>{image.credit} ↗</a>
          <Link to="/methodology#scientific-data-catalog">Explore how NVIP uses observations <ArrowUpRight size={16} /></Link>
          <small>Illustrative 3D rendering with lighting and rotation by NVIP. Surface map by <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</small>
        </div>
      </dialog>
    </div>
  );
}
