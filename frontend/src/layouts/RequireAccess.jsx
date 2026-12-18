import { Navigate, Outlet, useLocation } from 'react-router-dom';
import PageSkeleton from '../components/common/PageSkeleton.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function RequireAccess() {
  const { session, checking } = useAuth();
  const location = useLocation();

  if (session) return <Outlet />;
  if (checking) return <PageSkeleton standalone message="Checking session..." />;
  return <Navigate to="/login" state={{ from: location }} replace />;
}
