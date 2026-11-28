import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, FormField, ScientificNotice } from '../../components/common/primitives.jsx';
import PageShell from '../../components/common/PageShell.jsx';
import { roles } from '../../context/auth.js';
import { useAuth } from '../../hooks/useAuth.js';

function PreviewOptions({ selectedRole }) {
  const { startPreview } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = state?.from;

  function openPreview(role) {
    startPreview(role);
    navigate(from || '/hub', { replace: true });
  }

  return (
    <Card className="auth-preview">
      <h2>Development preview</h2>
      <p>Open the preliminary workspaces for this tab session without an account. The preview resets on refresh.</p>
      <div className="actions">
        {Object.entries(roles).map(([key, { label }]) => (
          <Button key={key} variant={selectedRole === key ? 'primary' : 'secondary'}
            onClick={() => openPreview(key)}>Preview as {label}</Button>
        ))}
      </div>
    </Card>
  );
}

export default function AuthPage({ register = false }) {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const roleKey = params.get('role');
  const selectedRole = Object.hasOwn(roles, roleKey) ? roleKey : null;
  return (
    <div className="frame auth-page">
      <PageShell title={register ? 'Create an account' : 'Sign in'} description="Account access is pending backend integration.">
        <Card>
          <ScientificNotice>These fields are disabled until account services are connected.</ScientificNotice>
          <form aria-label={register ? 'Registration preview' : 'Sign-in preview'}>
            {register && <FormField id="name" label="Name" autoComplete="name" disabled />}
            <FormField id="email" label="Email address" type="email" autoComplete="email" disabled />
            <FormField id="password" label="Password" type="password"
              autoComplete={register ? 'new-password' : 'current-password'} disabled />
            {register && selectedRole && <p>Selected account type <strong>{roles[selectedRole].label}</strong></p>}
            <Button type="submit" disabled>{register ? 'Create account' : 'Sign in'}</Button>
          </form>
          <p className="auth-link">
            <Link to={register ? '/login' : '/register'} state={state}>
              {register ? 'Go to sign in' : 'View registration'}
            </Link>
          </p>
        </Card>
        {import.meta.env.DEV && <PreviewOptions selectedRole={selectedRole} />}
      </PageShell>
    </div>
  );
}
