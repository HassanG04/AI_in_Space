import { useId, useRef, useState } from 'react';
import { ArrowRight, Compass, Orbit, Telescope, X } from 'lucide-react';
import { roles } from '../../context/auth.js';
import { useAccessibility } from '../../features/accessibility/context.js';
import AmbientSky from '../../features/ambient/AmbientSky.jsx';
import { Button } from './primitives.jsx';
import { roleFeatures } from './roleFeatures.js';
import './roleDetails.css';

export function RoleDetails({ role, description, action, to, onSelect }) {
  const title = useId();
  const summary = useId();
  const panel = useRef(null);
  const opener = useRef(null);
  const closeButton = useRef(null);
  const [open, setOpen] = useState(false);
  const { preferences } = useAccessibility();
  const { label } = roles[role];
  const Icon = role === 'researcher' ? Telescope : Compass;

  function show(event) {
    opener.current = event.currentTarget;
    delete panel.current.dataset.departing;
    panel.current.showModal();
    setOpen(true);
    closeButton.current?.focus({ preventScroll: true });
  }

  function close() {
    panel.current.close();
    setOpen(false);
  }

  function outside(event) {
    if (event.target !== panel.current) return;
    const { left, right, top, bottom } = panel.current.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
  }

  function keepFocus(event) {
    if (event.key !== 'Tab') return;
    const controls = panel.current.querySelectorAll('button:enabled, a[href]');
    const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
  }

  function follow(event) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    panel.current.dataset.departing = 'true';
    close();
  }

  return <>
    <button type="button" className="button role-details-trigger" onClick={show} aria-haspopup="dialog"
      aria-label={`Learn more about the ${label} role`}>Learn more <ArrowRight size={15} aria-hidden="true" /></button>
    <dialog ref={panel} className="role-dialog" data-role={role} data-surface="dark-media"
      aria-labelledby={title} aria-describedby={summary} onKeyDown={keepFocus} onClick={outside}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClose={() => { setOpen(false); opener.current?.focus({ preventScroll: true }); }}>
      <div className="role-dialog-stage">
        {open && !preferences.high_contrast && <AmbientSky scene={role === 'researcher' ? 'roleResearch' : 'roleExplorer'} />}
        <div className="role-dialog-orbit" aria-hidden="true"><i /><i /><i /></div>
        <button ref={closeButton} type="button" className="role-dialog-close" aria-label="Close role details" onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
        <div className="role-dialog-content">
          <div className="role-dialog-icon"><Icon size={28} aria-hidden="true" /></div>
          <h2 id={title}>{label}</h2>
          <p id={summary}>{description}</p>
          <ul className="role-dialog-features">
            {roleFeatures[role].map((feature) => <li key={feature}><Orbit size={17} aria-hidden="true" />{feature}</li>)}
          </ul>
          <div className="role-dialog-actions">
            {to ? <Button className="role-dialog-primary" to={to} onClick={follow}>{action}<ArrowRight size={18} aria-hidden="true" /></Button>
              : <Button className="role-dialog-primary" onClick={() => { onSelect(); close(); }}>{action}<ArrowRight size={18} aria-hidden="true" /></Button>}
            <Button className="role-dialog-secondary" variant="secondary" onClick={close}>{to ? 'Back to roles' : 'Back to registration'}</Button>
          </div>
        </div>
      </div>
    </dialog>
  </>;
}
