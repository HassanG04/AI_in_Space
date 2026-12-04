import { useState } from 'react';
import { useParams } from 'react-router-dom';
import PageShell from '../../components/common/PageShell.jsx';
import { Button, EmptyState, ScientificNotice } from '../../components/common/primitives.jsx';
import { roles } from '../../context/auth.js';
import { useAuth } from '../../hooks/useAuth.js';
import SoundSettings from '../../features/audio/SoundSettings.jsx';
import AccessibilitySettings from '../../features/accessibility/AccessibilitySettings.jsx';

export function ToolPage({ destination, tool }) {
  const { id } = useParams();
  return (
    <PageShell title={tool.name} description={tool.description} destination={destination}>
      {id && <p className="metadata">Candidate reference <strong>{id}</strong></p>}
      <EmptyState title="Workspace in preparation" description="Scientific data and analysis services will be connected in a later release.">
        {tool.path === 'catalog' && (
          <Button to="preview-candidate" variant="secondary">Open candidate page shell</Button>
        )}
      </EmptyState>
    </PageShell>
  );
}

export function Account() {
  const { preview, session, signOut } = useAuth();
  const [error, setError] = useState('');
  return (
    <PageShell title="Account and Settings" description="Adjust browser-local preferences and view NVIP account availability.">
      <ScientificNotice>
        {session ? `Signed in as ${session.name}.` : preview && `You are viewing the ${roles[preview.role].label} preview.`}
      </ScientificNotice>
      {session && <Button variant="secondary" onClick={() => signOut().catch(() => setError('Could not sign out. Please retry.'))}>Sign out</Button>}
      {error && <p role="alert">{error}</p>}
      <AccessibilitySettings />
      <SoundSettings />
    </PageShell>
  );
}
