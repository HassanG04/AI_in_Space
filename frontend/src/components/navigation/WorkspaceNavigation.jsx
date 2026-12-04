import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { destinations } from '../../destinations.js';

export default function WorkspaceNavigation({ open, followLink }) {
  const { pathname } = useLocation();
  return (
      <nav id="workspace-navigation" aria-label="Workspace navigation" className={'frame workspace-links' + (open ? ' is-open' : '')}>
        {destinations.map(({ key, path, name, Icon, tools }) => matchPath(path + '/*', pathname) ? (
          <div key={path} data-destination={key} className="workspace-context" role="group" aria-labelledby={'workspace-' + key}>
            <span id={'workspace-' + key} className="workspace-context-title"><Icon size={20} aria-hidden="true" /> {name}</span>
            <div className="workspace-subnav">
              <NavLink to={path} end onClick={followLink}>Discovery</NavLink>
              {tools.filter((tool) => !tool.path.includes(':')).map((tool) => (
                <NavLink key={tool.path} to={`${path}/${tool.path}`} end={tool.path !== 'catalog'}
                  onClick={followLink}>{tool.name}</NavLink>
              ))}
            </div>
          </div>
        ) : (
          <NavLink key={path} to={path} data-destination={key} onClick={followLink}>
            <Icon size={20} aria-hidden="true" /> {name}
          </NavLink>
        ))}
      </nav>
  );
}
