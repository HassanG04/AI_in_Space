import { useLocation } from 'react-router-dom';
import { workspaceForPath } from '../navigation/workspaceRoutes.js';
import './pageSkeleton.css';

function Lines() {
  return <div className="sk-lines"><span /><span /><span /></div>;
}

function Cards() {
  return <div className="sk-cards">
    {[0, 1, 2, 3].map(key => <div className="sk-panel" key={key}><span className="sk-icon" /><Lines /></div>)}
  </div>;
}

function Rows() {
  return <div className="sk-panel sk-table">
    {Array.from({ length: 8 }, (_, i) => <div key={i}><span /><span /><span /><span /><span /></div>)}
  </div>;
}

function Form({ register }) {
  return <div className="sk-form">
    <Lines />
    {register && <div className="sk-options"><span /><span /></div>}
    {Array.from({ length: register ? 4 : 2 }, (_, i) => <div key={i}><span /><span /></div>)}
    <span className="sk-submit" />
  </div>;
}

// Keep one text alternative. Placeholder shapes contain no account data or controls.
export function ContentSkeleton({ kind = 'list', message }) {
  return <div className="sk" role="status">
    <span className="sr-only">{message}</span>
    <div aria-hidden="true" className="sk-pulse">
      {kind === 'table' ? <Rows /> : kind === 'cards' ? <Cards /> : <Lines />}
    </div>
  </div>;
}

function Preview({ path, workspace }) {
  const table = ['/catalog', '/exoplanets', '/exoplanets/catalog', '/exoplanets/light-curves'].includes(path);
  const hero = path === '/' || path === '/hub';
  return <div className={hero ? 'sk-body sk-hero' : 'sk-body'}>
    <div className="sk-panel sk-banner"><Lines /></div>
    {table && <div className="sk-options"><span /><span /><span /></div>}
    {table ? <Rows /> : <div className={workspace || path === '/account' ? 'sk-columns' : undefined}><Cards /></div>}
  </div>;
}

export default function PageSkeleton({ standalone = false, message = 'Loading page...' }) {
  const path = useLocation().pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const workspace = workspaceForPath(path);
  const form = ['/login', '/register', '/account/verify', '/account/recover'].includes(path);
  const preview = <Preview path={path} workspace={workspace} />;
  return (
    <div className="sk" role="status" data-route-pending="" data-destination={workspace?.key}>
      <span className="sr-only">{message}</span>
      <div aria-hidden="true" className="sk-pulse">
        {form ? <div className={standalone ? 'sk-auth' : undefined}><Form register={path === '/register'} /></div>
          : standalone ? <>
            <div className="sk-nav"><span /><span /><span /></div>
            <div className={workspace ? 'workspace-full workspace-layout' : undefined}>
              {workspace && <div className="sk-side"><Lines /><Lines /></div>}
              <div className="workspace-main">
                {workspace && <div className="sk-crumb" />}
                {preview}
              </div>
            </div>
          </> : preview}
      </div>
    </div>
  );
}
