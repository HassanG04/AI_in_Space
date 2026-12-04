import { Link, Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/navigation/Footer.jsx';
import PublicNavbar from '../components/navigation/PublicNavbar.jsx';
import WorkspaceSidebar from '../components/navigation/WorkspaceSidebar.jsx';
import { roles } from '../context/auth.js';
import { useAudio } from '../features/audio/context.js';
import WorkspaceAccessibility from '../features/accessibility/WorkspaceAccessibility.jsx';
import { useAuth } from '../hooks/useAuth.js';

function SkipLink() {
  return <a className="skip-link" href="#main-content">Skip to content</a>;
}

export function PublicLayout() {
  return <PublicFrame><Outlet /></PublicFrame>;
}

function PublicFrame({ children }) {
  const landing = useLocation().pathname === '/';
  return (
    <div className={landing ? 'site-layout landing-layout' : 'site-layout'}>
      <SkipLink />
      <PublicNavbar landing={landing} />
      <main id="main-content" tabIndex={-1}>{children}</main>
      <Footer landing={landing} />
    </div>
  );
}

export function ExplorationLayout() {
  const hub = useLocation().pathname.replace(/\/+$/, '') === '/hub';
  const { session } = useAuth();
  return (
    <div className="site-layout">
      <SkipLink />
      <PublicNavbar exploration hub={hub} roleLabel={hub ? roles[session?.role]?.label : undefined} />
      <main id="main-content" tabIndex={-1}><Outlet /></main>
      <Footer />
    </div>
  );
}

export function WorkspaceLayout() {
  return <WorkspaceFrame><Outlet /></WorkspaceFrame>;
}

export function MethodologyLayout() {
  const { session } = useAuth();
  const Frame = session ? WorkspaceFrame : PublicFrame;
  return <Frame><Outlet /></Frame>;
}

function WorkspaceFrame({ children }) {
  const { onNavigationClick } = useAudio();
  const { pathname } = useLocation();
  return (
    <><SkipLink /><PublicNavbar exploration /><div className="workspace-layout">
      <WorkspaceSidebar />
      <div className="workspace-content">
        <div className="workspace-bar">
          <Link to="/hub" onClick={onNavigationClick}>Exploration Hub</Link>
          {pathname !== '/account' && <WorkspaceAccessibility key={pathname} />}
        </div>
          <main id="main-content" tabIndex={-1} className="workspace-main">{children}</main>
      </div>
    </div></>
  );
}
