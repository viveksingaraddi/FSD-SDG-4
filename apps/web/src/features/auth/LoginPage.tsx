import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from './AuthContext';
import { LoginForm } from './components/LoginForm';
import { LoginLayout } from './components/LoginLayout';
import { VisualPanel } from './components/VisualPanel';
import {
  ROLE_CONFIG_MAP,
  SELECTED_ROLE_STORAGE_KEY,
  type LoginRoleId,
} from './loginTokens';

function readSelectedRole(): LoginRoleId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'SCHOOL_ADMIN';
    const stored = window.localStorage.getItem(SELECTED_ROLE_STORAGE_KEY);
    if (stored && stored in ROLE_CONFIG_MAP) {
      return stored as LoginRoleId;
    }
    return 'SCHOOL_ADMIN';
  } catch {
    return 'SCHOOL_ADMIN';
  }
}

function writeSelectedRole(role: LoginRoleId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SELECTED_ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage access errors in private/restricted browsers
  }
}

export function LoginPage() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const [selectedRole, setSelectedRole] = useState<LoginRoleId>(readSelectedRole);

  const hasMultipleRoles = Boolean(user?.roles && user.roles.length > 1);

  if (!isLoading && isAuthenticated && user && !hasMultipleRoles) {
    // Multi-role accounts remain on /login so LoginForm can render the workspace selector.
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const handleSelectRole = (role: LoginRoleId) => {
    setSelectedRole(role);
    writeSelectedRole(role);
  };

  return (
    <LoginLayout
      visualPanel={<VisualPanel selectedRole={selectedRole} onSelectRole={handleSelectRole} />}
      formPanel={<LoginForm selectedRole={selectedRole} onSelectRole={handleSelectRole} />}
    />
  );
}

export default LoginPage;
