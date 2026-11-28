import { useState } from 'react';
import { AuthContext, roles } from './auth.js';

export default function AuthProvider({ children }) {
  const [previewRole, setPreviewRole] = useState(null);
  // Reserve session for a future backend-verified identity.
  const session = null;
  const preview = import.meta.env.DEV && previewRole ? { role: previewRole } : null;
  const startPreview = import.meta.env.DEV
    ? (role) => { if (Object.hasOwn(roles, role)) setPreviewRole(role); }
    : undefined;
  const endPreview = import.meta.env.DEV ? () => setPreviewRole(null) : undefined;

  return (
    <AuthContext.Provider value={{ session, preview, startPreview, endPreview }}>
      {children}
    </AuthContext.Provider>
  );
}
