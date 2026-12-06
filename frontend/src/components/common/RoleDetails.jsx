import { useState } from 'react';
import { ArrowRight, Compass, Orbit, Telescope } from 'lucide-react';
import { roles } from '../../context/auth.js';
import CelestialDialog from './CelestialDialog.jsx';
import { Button } from './primitives.jsx';
import { roleFeatures } from './roleFeatures.js';

export function RoleDetails({ role, description, action, to, onSelect }) {
  const [open, setOpen] = useState(false);
  const { label } = roles[role];
  const close = () => setOpen(false);

  function follow(event) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.currentTarget.closest('dialog').dataset.departing = 'true';
    close();
  }

  return <>
    <button type="button" className="button role-details-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog"
      aria-label={`Learn more about the ${label} role`}>Learn more <ArrowRight size={15} aria-hidden="true" /></button>
    <CelestialDialog open={open} onDismiss={close} role={role} title={label} description={description}
      Icon={role === 'researcher' ? Telescope : Compass}>
      <ul className="role-dialog-features">
        {roleFeatures[role].map((feature) => <li key={feature}><Orbit size={17} aria-hidden="true" />{feature}</li>)}
      </ul>
      <div className="role-dialog-actions">
        {to ? <Button className="role-dialog-primary" to={to} onClick={follow}>{action}<ArrowRight size={18} aria-hidden="true" /></Button>
          : <Button className="role-dialog-primary" onClick={() => { onSelect(); close(); }}>{action}<ArrowRight size={18} aria-hidden="true" /></Button>}
        <Button className="role-dialog-secondary" variant="secondary" onClick={close}>{to ? 'Back to roles' : 'Back to registration'}</Button>
      </div>
    </CelestialDialog>
  </>;
}
