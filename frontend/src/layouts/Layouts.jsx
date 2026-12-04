import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/common/primitives.jsx';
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

function PreviewBanner() {
  const { preview, endPreview } = useAuth();
  const navigate = useNavigate();
  if (!preview) return null;
  return (
    <aside className="preview-banner" aria-label="Preview mode">
      <span>Preview · {roles[preview.role].label}</span>
      <Button variant="secondary" onClick={() => { endPreview(); navigate('/login'); }}>Exit preview</Button>
    </aside>
  );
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
      <PreviewBanner />
      <main id="main-content" tabIndex={-1}><Outlet /></main>
      <Footer />
    </div>
  );
}

export function WorkspaceLayout() {
  return <WorkspaceFrame><Outlet /></WorkspaceFrame>;
}

export function MethodologyLayout() {
  const { session, preview } = useAuth();
  const Frame = session || preview ? WorkspaceFrame : PublicFrame;
  return <Frame><Outlet /></Frame>;
}

function WorkspaceFrame({ children }) {
  const { onNavigationClick } = useAudio();
  const { pathname } = useLocation();
  return (
    <div className="workspace-layout">
      <SkipLink />
      <WorkspaceSidebar />
      <div className="workspace-content">
        <div className="workspace-bar">
          <Link to="/hub" onClick={onNavigationClick}>Exploration Hub</Link>
          {pathname !== '/account' && <WorkspaceAccessibility key={pathname} />}
        </div>
        <PreviewBanner />
        <main id="main-content" tabIndex={-1} className="workspace-main">{children}</main>
      </div>
    </div>
  );
}
