import WorkspaceNavigation from './WorkspaceNavigation.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import ThemeToggle from '../../features/accessibility/ThemeToggle.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, Menu, UserRound, X } from 'lucide-react';
import SoundToggle from '../../features/audio/SoundToggle.jsx';
import { useAudio } from '../../features/audio/context.js';
import Logo from '../branding/Logo.jsx';
import { Button } from '../common/primitives.jsx';

export default function PublicNavbar({ exploration = false, landing = false, hub = false, roleLabel }) {
  const { session, signOut } = useAuth();
  const workspace = exploration || Boolean(session);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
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
        <Link to="/" aria-label="NVIP home" onClick={followLink}><Logo /></Link>
        <NavLink className="science-shortcut" to="/methodology" onClick={followLink}>Behind the Science</NavLink>
        <div className="sound-nav-actions">
          <ThemeToggle /><SoundToggle />
          {session && <button type="button" className="nav-logout" onClick={() => {
            setLogoutError(false);
            signOut().catch(() => setLogoutError(true));
          }}><LogOut aria-hidden="true" size={17} /> Logout</button>}
          <button ref={toggle} className="menu-toggle" type="button" onClick={() => setOpen(!open)}
            aria-expanded={open} aria-controls={workspace ? 'site-navigation workspace-navigation' : 'site-navigation'} aria-label={workspace ? (open ? 'Close workspace menu' : 'Open workspace menu') : (open ? 'Close menu' : 'Open menu')}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <nav id="site-navigation" aria-label="Main navigation" className={open ? 'is-open' : ''}>
          {!workspace && <NavLink to="/accessibility" onClick={followLink}>Accessibility</NavLink>}
          {workspace ? (
            <>
              <NavLink to="/hub" end onClick={followLink}>Exploration Hub</NavLink>

              {roleLabel && <span className="hub-nav-role">{roleLabel}</span>}
              <NavLink to="/account" className={hub ? 'hub-account-link' : undefined} onClick={followLink}>
                {hub && <UserRound size={18} aria-hidden="true" />}
                Account and Settings
              </NavLink>
            </>
          ) : (
            <>
              {landing && <Link to="/#overview" onClick={followLink}>About NVIP</Link>}
              <Link to="/#destinations" onClick={followLink}>Destinations</Link>

              <Button to="/login" variant="secondary" onClick={followLink}>Sign in</Button>
            </>
          )}
        </nav>
      </div>
      {session && logoutError && <p className="frame logout-error" role="alert">Could not sign out. Please retry.</p>}
      {workspace && <WorkspaceNavigation open={open} followLink={followLink} />}
    </header>
  );
}
