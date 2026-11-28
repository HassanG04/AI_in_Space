import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../branding/Logo.jsx';
import { Button } from '../common/primitives.jsx';

export default function PublicNavbar({ exploration = false }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="frame navbar">
        <Link to={exploration ? '/hub' : '/'} onClick={close}><Logo /></Link>
        <button className="menu-toggle" type="button" onClick={() => setOpen(!open)}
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
              <Link to="/#destinations" onClick={close}>Destinations</Link>
              <NavLink to="/methodology" data-destination="methodology" onClick={close}>Behind the Science</NavLink>
              <Button to="/login" variant="secondary" onClick={close}>Sign in</Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
