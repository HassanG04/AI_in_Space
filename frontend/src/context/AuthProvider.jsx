import { useEffect, useRef, useState } from 'react';
import { AuthContext, previewEnabled, roles } from './auth.js';
import { apiFetch } from '../services/api.js';
import { submitWorkspace } from '../services/workspace.js';

export default function AuthProvider({ children }) {
  const [previewRole, setPreviewRole] = useState(null);
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const restore = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    restore.current = controller;
    apiFetch('/web/auth/me', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) })
      .then(({ user }) => { if (!controller.signal.aborted) setSession(user); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, []);
  async function authenticate(action, fields) {
    const { user } = await submitWorkspace('/web/auth/' + action, fields);
    restore.current?.abort();
    setChecking(false);
    setPreviewRole(null);
    setSession(user);
    return user;
  }
  async function signOut() {
    await submitWorkspace('/web/auth/logout', {});
    restore.current?.abort();
    setChecking(false);
    setSession(null);
    setPreviewRole(null);
  }
  const preview = !session && previewEnabled && previewRole ? { role: previewRole } : null;
  const startPreview = previewEnabled
    ? (role) => { if (Object.hasOwn(roles, role)) setPreviewRole(role); }
    : undefined;
  const endPreview = previewEnabled ? () => setPreviewRole(null) : undefined;

  return (
    <AuthContext.Provider value={{ session, preview, checking, authenticate, signOut, startPreview, endPreview }}>
      {children}
    </AuthContext.Provider>
  );
}
