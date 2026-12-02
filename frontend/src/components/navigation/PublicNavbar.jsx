import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, UserRound, X } from 'lucide-react';
import SoundToggle from '../../features/audio/SoundToggle.jsx';
import { useAudio } from '../../features/audio/context.js';
import Logo from '../branding/Logo.jsx';
import { Button } from '../common/primitives.jsx';

export default function PublicNavbar({ exploration = false, landing = false, hub = false, roleLabel }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef(null);
  const { onNavigationClick } = useAudio();
  const close = () => setOpen(false);

  function followLink(event) {
    onNavigationClick(event);
    close();
  }

  useEffect(() => {
    if (!landing) return undefined;
    function updateHeader() { setScrolled(window.scrollY > 32); }
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    return () => window.removeEventListener('scroll', updateHeader);
  }, [landing]);

  function closeOnEscape(event) {
    if (event.key === 'Escape' && open) {
      close();
      toggle.current?.focus();
    }
  }

  return (
    <header className={`site-header${hub ? ' hub-header' : ''}${landing ? ' landing-header' : ''}${scrolled ? ' is-scrolled' : ''}`}
      onKeyDown={closeOnEscape}>
      <div className="frame navbar">
        <Link to={exploration ? '/hub' : '/'} onClick={followLink}><Logo /></Link>
        <div className="sound-nav-actions">
          <SoundToggle />
          <button ref={toggle} className="menu-toggle" type="button" onClick={() => setOpen(!open)}
            aria-expanded={open} aria-controls="site-navigation" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <nav id="site-navigation" aria-label="Main navigation" className={open ? 'is-open' : ''}>
          {!exploration && <NavLink to="/accessibility" onClick={followLink}>Accessibility</NavLink>}
          {exploration ? (
            <>
              <NavLink to="/hub" end onClick={followLink}>Exploration Hub</NavLink>
              <NavLink to="/methodology" data-destination="methodology" onClick={followLink}>Behind the Science</NavLink>
              {roleLabel && <span className="hub-nav-role">{roleLabel}</span>}
              <NavLink to="/account" className={hub ? 'hub-account-link' : undefined} onClick={followLink}>
                {hub && <UserRound size={18} aria-hidden="true" />}
                {hub ? 'Account and Settings' : 'Account'}
              </NavLink>
            </>
          ) : (
            <>
              {landing && <Link to="/#overview" onClick={followLink}>About NVIP</Link>}
              <Link to="/#destinations" onClick={followLink}>Destinations</Link>
              {landing ? <Link to="/#science" onClick={followLink}>Behind the Science</Link> : (
                <NavLink to="/methodology" data-destination="methodology" onClick={followLink}>Behind the Science</NavLink>
              )}
              {landing ? (
                <div className="navbar-actions">
                  <Button to="/login" variant="secondary" onClick={followLink}>Sign in</Button>
                  <Button to="/#accounts" onClick={followLink}>Get started</Button>
                </div>
              ) : <Button to="/login" variant="secondary" onClick={followLink}>Sign in</Button>}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
