import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/branding/Logo.jsx';
import SoundToggle from '../features/audio/SoundToggle.jsx';
import { useAudio } from '../features/audio/context.js';
import '../pages/account/auth.css';

export default function AuthLayout() {
  const { onNavigationClick } = useAudio();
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
      <figure className="auth-image">
        <img src={`${import.meta.env.BASE_URL}imagery/cosmic-cliffs.webp`} width={1280} height={741}
          alt="Webb infrared view of young stars above a ridge of gas and dust in the Carina Nebula." />
        <div className="auth-editorial">
          <p className="auth-editorial-title">Discovery never ends.</p>
          <p>There is always more to observe, understand, and explore.</p>
        </div>
        <figcaption>
          <span>Cosmic Cliffs · Webb NIRCam</span>
          <a href="https://esawebb.org/images/weic2205a/">NASA, ESA, CSA, and STScI</a>
        </figcaption>
      </figure>
    </div>
  );
}
