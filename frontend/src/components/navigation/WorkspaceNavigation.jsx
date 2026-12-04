import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { destinations } from '../../destinations.js';

export default function WorkspaceNavigation({ open, followLink }) {
  const { pathname } = useLocation();
  const active = destinations.find(({ path }) => matchPath(path + '/*', pathname));

  return (
    <nav id="workspace-navigation" aria-label="Workspace navigation" className={'frame workspace-links' + (open ? ' is-open' : '')}>
      <div className="workspace-destinations">
        {destinations.map(({ key, path, name, Icon }) => (
          <NavLink key={path} to={path} data-destination={key} onClick={followLink}>
            <Icon size={18} aria-hidden="true" /> {name}
          </NavLink>
        ))}
      </div>
      {active && <div className="workspace-subnav" data-destination={active.key} role="group" aria-label={active.name + ' tools'}>
        <NavLink to={active.path} end onClick={followLink}>Discovery</NavLink>
        {active.tools.filter(tool => !tool.path.includes(':')).map(tool => (
          <NavLink key={tool.path} to={active.path + '/' + tool.path} end={tool.path !== 'catalog'} onClick={followLink}>
            {tool.name}
          </NavLink>
        ))}
      </div>}
    </nav>
  );
}
