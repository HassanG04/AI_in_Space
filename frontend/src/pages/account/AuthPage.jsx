import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, Telescope } from 'lucide-react';
import { Button, FormField } from '../../components/common/primitives.jsx';
import { previewEnabled, roles } from '../../context/auth.js';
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
            <label className="auth-role" key={key} data-destination={accent}>
              <input type="radio" name="role" value={key} checked={selectedRole === key}
                aria-labelledby={`role-${key}-label`} aria-describedby={`role-${key}-description`}
                onChange={() => onChange(key)} />
              <span className="auth-role-label" id={`role-${key}-label`}>
                <Icon size={18} aria-hidden="true" /> {label}
              </span>
              <span className="auth-role-description" id={`role-${key}-description`}>{description}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PreviewOptions({ selectedRole }) {
  const { startPreview } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  function openPreview(role) {
    startPreview(role);
    navigate(state?.from || '/hub', { replace: true });
  }

  return (
    <aside className="auth-dev" aria-labelledby="auth-dev-title">
      <h2 id="auth-dev-title">{import.meta.env.DEV ? 'Development preview' : 'Public demo'}</h2>
      <p>Explore the workspaces without an account. Preview access resets on refresh.</p>
      <div className="actions">
        {Object.entries(roles).map(([key, { label }]) => (
          <Button key={key} variant="secondary" data-destination={rolePresentation[key].accent}
            className={selectedRole === key ? 'auth-dev-selected' : ''}
            onClick={() => openPreview(key)}>Preview as {label}</Button>
        ))}
      </div>
    </aside>
  );
}

export default function AuthPage({ register = false }) {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { authenticate, session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const roleKey = params.get('role');
  const selectedRole = Object.hasOwn(roles, roleKey) ? roleKey : 'explorer';
  const title = register ? 'Create your account.' : 'Sign in.';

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
      navigate(state?.from || (account.role === 'researcher' ? '/research/workspaces' : '/hub'), { replace: true });
    } catch (reason) {
      setError(({ 400: 'Check your name, email and password.', 401: 'Unable to sign in. Check your credentials or try again later.',
        409: 'Unable to create an account with this email. Try signing in.', 429: 'Sign-in is busy. Try again shortly.' })[reason.status] ||
        'The account service is unavailable. Try again shortly.');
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
        {error && <p className="auth-availability" role="alert">{error}</p>}
        <fieldset className="auth-credentials" aria-label="Account credentials" disabled={busy}>
          {register && <FormField id="name" name="name" label="Full name" autoComplete="name" required maxLength={100} />}
          <FormField id="email" name="email" label="Email address" type="email" autoComplete={register ? 'email' : 'username'} required maxLength={255} />
          <FormField id="password" name="password" label="Password" type="password" required minLength={register ? 12 : undefined} maxLength={128}
            hint={register ? 'Use at least 12 characters.' : undefined}
            autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <FormField id="confirm-password" name="confirm" label="Confirm password" type="password" autoComplete="new-password" required />}
        </fieldset>
        <Button className="auth-submit" type="submit" disabled={busy}>
          {register ? `Create ${roles[selectedRole].label} account` : 'Sign in'}
        </Button>
      </form>
      <p className="auth-switch">
        {register ? 'Already have an account?' : 'New to NVIP?'}{' '}
        <Link to={register ? '/login' : '/register'} state={state}>
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
      {previewEnabled && !session && <PreviewOptions selectedRole={register ? selectedRole : undefined} />}
    </section>
  );
}
