import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Button, SectionHeading } from '../../components/common/primitives.jsx';
import { useAccessibility } from '../../features/accessibility/context.js';
import { simulateTransit, transitBrightness } from '../exoplanets/lightCurves/photometry.js';

const radiusRatio = .14;
const star = { x: 150, y: 71, radius: 53 };
const start = -150;
const end = 150;
const playbackDuration = 7600;
const maxDepth = radiusRatio ** 2;
const curveX = (time) => 12 + (time + 1.5) * 92;
const curveY = (brightness) => 17 + ((1 - brightness) / maxDepth) * 95;
// Two model time units from first to last contact make time equal to normalized position.
const curve = simulateTransit(radiusRatio, 2).map(({ x, y }) => `${curveX(x)},${curveY(y)}`).join(' ');

export default function LandingTransit() {
  const { reducedMotion } = useAccessibility();
  const [position, setPosition] = useState(start);
  const [playFrom, setPlayFrom] = useState(null);
  const demo = useRef(null);

  // Discard the playback request so disabling reduced motion can't resume it.
  if (reducedMotion && playFrom !== null) setPlayFrom(null);

  useEffect(() => {
    if (playFrom === null || reducedMotion) return;

    let started;
    let frame;
    function advance(now) {
      started ??= now;
      const next = Math.min(end, playFrom + Math.floor((now - started) * (end - start) / playbackDuration));
      setPosition(next);
      if (next === end) setPlayFrom(null);
      else frame = requestAnimationFrame(advance);
    }

    function pauseWhenHidden() {
      if (document.hidden) setPlayFrom(null);
    }

    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlayFrom(null);
    }) : null;
    observer?.observe(demo.current);
    document.addEventListener('visibilitychange', pauseWhenHidden);
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', pauseWhenHidden);
    };
  }, [playFrom, reducedMotion]);

  const playing = playFrom !== null && !reducedMotion;
  const modelPosition = position / 100;
  const separation = modelPosition * (1 + radiusRatio);
  const brightness = transitBrightness(radiusRatio, separation);
  const brightnessLabel = `${(brightness * 100).toFixed(2)}%`;
  const phase = Math.abs(modelPosition) >= 1 ? 'Outside transit'
    : Math.abs(separation) <= 1 - radiusRatio ? 'Full transit' : 'Partial transit';
  const markerX = curveX(modelPosition);
  const markerY = curveY(brightness);

  function togglePlayback() {
    if (reducedMotion) return;
    if (playing) {
      setPlayFrom(null);
    } else {
      const next = position === end ? start : position;
      setPosition(next);
      setPlayFrom(next);
    }
  }

  function seek(next) {
    setPlayFrom(null);
    setPosition(next);
  }

  return (
    <section id="science" className="landing-transit" data-destination="exoplanets" aria-labelledby="science-title">
      <div className="frame landing-section landing-transit-inner" data-reveal>
        <div className="landing-transit-intro">
          <p className="landing-label">Explore a transit</p>
          <SectionHeading id="science-title" title="Some discoveries begin with a shadow." tabIndex={-1} />
          <p>When a planet passes in front of its star, even a small dip in brightness can reveal a world we cannot see directly.</p>
          <p>The curve drops as the planet covers more of the stellar disk and rises as it moves away. In this central crossing, the planet blocks about 2% of the star’s light at mid-transit.</p>
          <Button to="/exoplanets/light-curves" variant="tertiary">Visit the Light Curve Lab <ArrowRight size={18} aria-hidden="true" /></Button>
        </div>

        <div className="transit-demo" ref={demo}>
          <header className="transit-demo-header">
            <h3>Illustrative simulation</h3>
            <div className="transit-readout"><span>{phase}</span><data value={brightness}>{brightnessLabel} brightness</data></div>
          </header>
          <div className="transit-figures" aria-hidden="true">
            <div className="transit-panel">
              <p>Projected crossing</p>
              <svg viewBox="0 0 300 143" aria-hidden="true" focusable="false">
                <defs>
                  <radialGradient id="landing-transit-star" cx="36%" cy="35%" r="68%">
                    <stop stopColor="#fff1ce" />
                    <stop offset=".7" stopColor="#efbd77" />
                    <stop offset="1" stopColor="#d38855" />
                  </radialGradient>
                </defs>
                <path className="transit-guide" d="M29 71H271" />
                <circle className="transit-star" cx={star.x} cy={star.y} r={star.radius} />
                <circle className="transit-planet" cx={star.x + star.radius * separation} cy={star.y} r={star.radius * radiusRatio} />
              </svg>
              <p className="transit-axis"><span>Ingress</span><span>Egress</span></p>
            </div>
            <div className="transit-panel">
              <p>Relative brightness</p>
              <div className="transit-plot">
                <span className="transit-axis transit-axis-y"><span>100%</span><span>{((1 - maxDepth) * 100).toFixed(2)}%</span></span>
                <svg viewBox="0 0 300 143" aria-hidden="true" focusable="false">
                  <path className="transit-guide" d="M12 17H288M12 112H288" />
                  <path className="transit-axis-line" d="M12 9V128H288" />
                  <polyline className="transit-curve" points={curve} />
                  <path className="transit-guide transit-marker-line" d={`M${markerX} 9V128`} />
                  <circle className="transit-marker" cx={markerX} cy={markerY} r="5" />
                </svg>
              </div>
              <p className="transit-axis transit-axis-time"><span>Before</span><span>Time</span><span>After</span></p>
            </div>
          </div>
          <div className="transit-controls">
            <div className="transit-scrubber">
              <label htmlFor="transit-position">Position along the transit path</label>
              <input id="transit-position" type="range" min={start} max={end} value={position}
                aria-valuetext={`${Math.round((position - start) / (end - start) * 100)}% along the path, ${phase.toLowerCase()}, ${brightnessLabel} brightness`}
                onFocus={() => setPlayFrom(null)} onChange={(event) => seek(Number(event.target.value))} />
            </div>
            <div className="actions">
              <Button onClick={togglePlayback} aria-disabled={reducedMotion || undefined}
                aria-describedby={reducedMotion ? 'transit-motion-note' : undefined}>
                {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                {playing ? 'Pause transit' : 'Play transit'}
              </Button>
              <Button variant="secondary" onClick={() => seek(start)}><RotateCcw size={17} aria-hidden="true" /> Reset</Button>
            </div>
            {reducedMotion && <p id="transit-motion-note">Reduced motion is on. Move the position slider to explore each stage.</p>}
          </div>
          <p className="transit-note">The model assumes uniform stellar brightness and constant projected speed. The star’s shading is decorative. The curve contains no observational data.</p>
        </div>
      </div>
    </section>
  );
}
