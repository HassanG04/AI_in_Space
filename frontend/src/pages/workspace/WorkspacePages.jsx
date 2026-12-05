import { useParams } from 'react-router-dom';
import PageShell from '../../components/common/PageShell.jsx';
import { EmptyState, ScientificNotice } from '../../components/common/primitives.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import SoundSettings from '../../features/audio/SoundSettings.jsx';
import AccessibilitySettings from '../../features/accessibility/AccessibilitySettings.jsx';

export function ToolPage({ destination, tool }) {
  const { id } = useParams();
  return (
    <PageShell title={tool.name} description={tool.description} destination={destination}>
      {id && <p className="metadata">Candidate reference <strong>{id}</strong></p>}
      <EmptyState title="Workspace in preparation" description="Scientific data and analysis services will be connected in a later release." />
    </PageShell>
  );
}

export function Account() {
  const { session } = useAuth();
  return (
    <PageShell title="Account and Settings" description="Adjust browser-local preferences and view NVIP account availability.">
      <ScientificNotice>
        {session ? `Signed in as ${session.name}.` : null}
      </ScientificNotice>
      <AccessibilitySettings />
      <SoundSettings />
    </PageShell>
  );
}
