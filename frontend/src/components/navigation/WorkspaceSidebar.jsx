import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Home, Menu, UserRound, X } from 'lucide-react';
import Logo from '../branding/Logo.jsx';
import { destinations, methodology } from '../../destinations.js';

export default function WorkspaceSidebar() {
  const [open, setOpen] = useState(false);
  const links = [
    { path: '/hub', name: 'Home', Icon: Home },
    ...destinations,
    methodology,
    { path: '/account', name: 'Account', Icon: UserRound },
  ];

  return (
    <aside className="workspace-sidebar">
      <div className="sidebar-header">
        <Link to="/hub"><Logo /></Link>
        <button className="menu-toggle" type="button" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-controls="workspace-navigation"
          aria-label={open ? 'Close workspace menu' : 'Open workspace menu'}>
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <nav id="workspace-navigation" aria-label="Workspace navigation" className={open ? 'is-open' : ''}>
        {links.map(({ key, path, name, Icon }) => (
          <NavLink key={path} to={path} data-destination={key} onClick={() => setOpen(false)}>
            <Icon size={20} aria-hidden="true" /> {name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
