import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/branding/Logo.jsx';
import AmbientMotionControl from '../features/ambient/AmbientMotionControl.jsx';
import AmbientSky from '../features/ambient/AmbientSky.jsx';
import SoundToggle from '../features/audio/SoundToggle.jsx';
import { useAudio } from '../features/audio/context.js';
import { imagery } from '../pages/public/imagery.js';
import '../pages/account/auth.css';

export default function AuthLayout() {
  const { onNavigationClick } = useAudio();
  const { saturn } = imagery;
  return (
    <div className="auth-layout">
      <a className="skip-link" href="#main-content">Skip to account form</a>
      <header className="auth-header">
        <Link to="/" className="auth-brand" onClick={onNavigationClick}><Logo variant="primary" size={46} /></Link>
        <div className="sound-nav-actions">
          <Link to="/" className="auth-back" onClick={onNavigationClick}><ArrowLeft size={16} aria-hidden="true" /> Back to NVIP</Link>
          <SoundToggle />
          <Link to="/accessibility" className="auth-back" onClick={onNavigationClick}>Accessibility</Link>
        </div>
      </header>
      <main id="main-content" className="auth-main" tabIndex={-1}>
        <Outlet />
      </main>
      <figure className="auth-image" aria-labelledby="auth-image-credit">
        <AmbientSky scene="saturn" />
        <div className="auth-orbits" aria-hidden="true" />
        <img className="auth-saturn" src={saturn.src} width={saturn.width} height={saturn.height}
          alt={saturn.alt} decoding="async" />
        <div className="auth-editorial motion-enter">
          <p className="auth-editorial-title">The universe is waiting.</p>
          <p>A world of discovery begins with curiosity.</p>
        </div>
        <AmbientMotionControl />
        <figcaption id="auth-image-credit">
          <span>{saturn.title} · {saturn.kind}</span>
          <a href={saturn.source}>{saturn.credit}</a>
        </figcaption>
      </figure>
    </div>
  );
}
