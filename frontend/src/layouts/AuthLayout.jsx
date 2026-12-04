import ThemeToggle from '../features/accessibility/ThemeToggle.jsx';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/branding/Logo.jsx';
import AmbientSky from '../features/ambient/AmbientSky.jsx';
import SoundToggle from '../features/audio/SoundToggle.jsx';
import { useAudio } from '../features/audio/context.js';
import { useEffect, useRef } from 'react';
import '../pages/account/auth.css';

export default function AuthLayout() {
  const { onNavigationClick } = useAudio();
  const disk = useRef(null);
  useEffect(() => {
    const video = disk.current;
    let visible = false;
    function sync() {
      if (visible && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync); video.pause(); };
  }, []);
  return (
    <div className="auth-layout">
      <a className="skip-link" href="#main-content">Skip to account form</a>
      <header className="auth-header">
        <Link to="/" className="auth-brand" onClick={onNavigationClick}><Logo variant="primary" size={46} /></Link>
        <div className="sound-nav-actions">
          <Link to="/" className="auth-back" onClick={onNavigationClick}><ArrowLeft size={16} aria-hidden="true" /> Back to NVIP</Link>
          <ThemeToggle /><SoundToggle />
          <Link to="/accessibility" className="auth-back" onClick={onNavigationClick}>Accessibility</Link>
        </div>
      </header>
      <main id="main-content" className="auth-main" tabIndex={-1}>
        <Outlet />
      </main>
      <figure className="auth-image" aria-labelledby="auth-image-credit">
        <AmbientSky scene="saturn" />
        <div className="auth-orbits" aria-hidden="true" />
        <video className="auth-disk" ref={disk} muted loop playsInline preload="metadata"
          poster="/imagery/accretion-disk.webp" src="/imagery/accretion-disk.webm"
          aria-label="Glowing gas orbiting a black hole in a NASA simulation" />
        <div className="auth-editorial motion-enter">
          <p className="auth-editorial-title">The universe is waiting.</p>
          <p>A world of discovery begins with curiosity.</p>
        </div>
        <figcaption id="auth-image-credit">
          <span>Black hole accretion disk · Simulation</span>
          <a href="https://svs.gsfc.nasa.gov/13326/">NASA Goddard / Jeremy Schnittman</a>
        </figcaption>
      </figure>
    </div>
  );
}
