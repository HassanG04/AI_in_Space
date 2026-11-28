import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../branding/Logo.jsx';
import { Button } from '../common/primitives.jsx';

export default function PublicNavbar({ exploration = false, landing = false }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef(null);
  const close = () => setOpen(false);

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
    <header className={`site-header${landing ? ' landing-header' : ''}${scrolled ? ' is-scrolled' : ''}`}
      onKeyDown={closeOnEscape}>
      <div className="frame navbar">
        <Link to={exploration ? '/hub' : '/'} onClick={close}><Logo /></Link>
        <button ref={toggle} className="menu-toggle" type="button" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-controls="site-navigation" aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav id="site-navigation" aria-label="Main navigation" className={open ? 'is-open' : ''}>
          {exploration ? (
            <>
              <NavLink to="/hub" end onClick={close}>Exploration Hub</NavLink>
              <NavLink to="/methodology" data-destination="methodology" onClick={close}>Behind the Science</NavLink>
              <NavLink to="/account" onClick={close}>Account</NavLink>
            </>
          ) : (
            <>
              {landing && <Link to="/#overview" onClick={close}>About NVIP</Link>}
              <Link to="/#destinations" onClick={close}>Destinations</Link>
              {landing ? <Link to="/#science" onClick={close}>Behind the Science</Link> : (
                <NavLink to="/methodology" data-destination="methodology" onClick={close}>Behind the Science</NavLink>
              )}
              {landing ? (
                <div className="navbar-actions">
                  <Button to="/login" variant="secondary" onClick={close}>Sign in</Button>
                  <Button to="/#accounts" onClick={close}>Get started</Button>
                </div>
              ) : <Button to="/login" variant="secondary" onClick={close}>Sign in</Button>}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
