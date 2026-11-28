import { useAuth } from '../../hooks/useAuth.js';

export function useResearcherPresentation() {
  const { session, preview } = useAuth();
  return (session?.role ?? (import.meta.env.DEV ? preview?.role : undefined)) === 'researcher';
}
