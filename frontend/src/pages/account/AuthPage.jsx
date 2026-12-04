import { magneticCard } from '../../components/common/magneticCard.js';
import { RoleDetails } from '../../components/common/RoleDetails.jsx';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, LoaderCircle, Telescope } from 'lucide-react';
import { Button, FormField } from '../../components/common/primitives.jsx';
import { roles } from '../../context/auth.js';
import { useAuth } from '../../hooks/useAuth.js';

const rolePresentation = {
  explorer: {
    accent: 'exoplanets',
    Icon: Compass,
    description: 'Explore science through interactive learning and accessible explanations.',
  },
  researcher: {
    accent: 'research',
    Icon: Telescope,
    description: 'Investigate in depth with scientific analysis and broader planned literature access.',
  },
};

function RoleChoice({ selectedRole, onChange }) {
  return (
    <fieldset className="auth-role-group">
      <legend>Choose an account type</legend>
      <div className="auth-role-options">
        {Object.entries(roles).map(([key, { label }]) => {
          const { accent, description, Icon } = rolePresentation[key];
          return (
            <div key={key} className="role-choice" data-destination={accent} onPointerMove={magneticCard}><label className="auth-role" data-destination={accent}>
              <input type="radio" name="role" value={key} checked={selectedRole === key}
                aria-labelledby={`role-${key}-label`} aria-describedby={`role-${key}-description`}
                onClick={event => event.currentTarget.closest(".role-choice").querySelector(".role-details-trigger").click()} onChange={() => onChange(key)} />
              <span className="auth-role-label" id={`role-${key}-label`}>
                <Icon size={18} aria-hidden="true" /> {label}
              </span>
              <span className="auth-role-description" id={`role-${key}-description`}>{description}</span>
            </label><RoleDetails role={key} description={description}><button type="button" className="button" onClick={event => {
              onChange(key); event.currentTarget.closest('dialog').close();
            }}>Choose {label}</button></RoleDetails></div>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function AuthPage({ register = false }) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { authenticate } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const roleKey = params.get('role');
  const selectedRole = Object.hasOwn(roles, roleKey) ? roleKey : 'explorer';
  const title = register ? 'Create your account.' : 'Sign in.';
  const submitLabel = register ? `Create ${roles[selectedRole].label} account` : 'Sign in';
  const pendingLabel = register ? 'Creating account…' : 'Signing in…';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (register && fields.password !== fields.confirm) { setError('The passwords differ.'); return; }
    setBusy(true);
    setError('');
    try {
      const account = await authenticate(register ? 'register' : 'login', register
        ? { name: fields.name, role: selectedRole, email: fields.email, password: fields.password }
        : { email: fields.email, password: fields.password });
      const destination = register
        ? state?.from || (account.role === 'researcher' ? '/research/workspaces' : '/hub')
        : '/hub';
      navigate(destination, { replace: true });
    } catch (reason) {
      const messages = {
        400: register ? 'Check your name, email and password.' : 'Incorrect email or password.',
        401: register ? 'Unable to sign in. Check your credentials or try again later.' : 'Incorrect email or password.',
        409: 'Unable to create an account with this email. Try signing in.',
        429: 'Sign-in is busy. Try again shortly.',
      };
      setError(messages[reason.status] || 'The account service is unavailable. Try again shortly.');
    } finally { setBusy(false); }
  }

  function selectRole(role) {
    const next = new URLSearchParams(params);
    next.set('role', role);
    setParams(next, { replace: true, preventScrollReset: true, state });
  }

  return (
    <section className="auth-content motion-enter" aria-labelledby="auth-title"
      data-destination={register ? rolePresentation[selectedRole].accent : undefined}>
      <header className="auth-heading">
        <p className="auth-kicker">{register ? 'Join NVIP' : 'Welcome back'}</p>
        <h1 id="auth-title">{title}</h1>
        <p>{register ? 'Choose how you want to explore the universe.' : 'Your next discovery awaits.'}</p>
      </header>
      <form aria-labelledby="auth-title" onSubmit={submit}>
        {register && <RoleChoice selectedRole={selectedRole} onChange={selectRole} />}
        <fieldset className="auth-credentials" aria-label="Account credentials" disabled={busy}
          onInput={() => setError('')}>
          {register && <FormField id="name" name="name" label="Full name" autoComplete="name" required maxLength={100} />}
          <FormField id="email" name="email" label="Email address" type="email" autoComplete={register ? 'email' : 'username'} required maxLength={255} />
          <FormField id="password" name="password" label="Password" type="password" required minLength={register ? 12 : undefined} maxLength={128}
            hint={register ? 'Use at least 12 characters.' : undefined}
            autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <FormField id="confirm-password" name="confirm" label="Confirm password" type="password" autoComplete="new-password" required />}
        </fieldset>
        <Button className="auth-submit" type="submit" disabled={busy} aria-live="polite">
          {busy && <LoaderCircle className="spinner" size={18} aria-hidden="true" />}
          {busy ? pendingLabel : submitLabel}
        </Button>
        {error && <p className="auth-availability" role="alert">{error}</p>}
      </form>
      <p className="auth-switch">
        {register ? 'Already have an account?' : 'New to NVIP?'}{' '}
        <Link to={register ? '/login' : '/register'} state={state}>
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  );
}
