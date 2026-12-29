import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isSheetsConfigured } from '../lib/sheetsApi.js';
import { SetupNotice } from '../components/SetupNotice';

export function AdminGuard({ children }: { children: ReactNode }) {
  const { authenticated } = useAuth();
  const location = useLocation();

  if (!isSheetsConfigured) {
    return <SetupNotice mode="unconfigured" />;
  }
  if (!authenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
