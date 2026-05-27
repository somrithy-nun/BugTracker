import { ReactNode, useEffect } from 'react';
import { AuthSession } from './api';

interface ProtectedRouteProps {
  session: AuthSession | null;
  children: ReactNode;
  allowedRoles?: string[];
  onUnauthorized: () => void;
  onForbidden: () => void;
}

export function ProtectedRoute({
  session,
  children,
  allowedRoles,
  onUnauthorized,
  onForbidden
}: ProtectedRouteProps) {
  useEffect(() => {
    if (!session) {
      onUnauthorized();
      return;
    }

    if (allowedRoles && !allowedRoles.includes(session.user.role)) {
      onForbidden();
    }
  }, [allowedRoles, onForbidden, onUnauthorized, session]);

  if (!session || (allowedRoles && !allowedRoles.includes(session.user.role))) {
    return null;
  }

  return <>{children}</>;
}
