/**
 * Global auth state via the Context API (per the brief: Context API / Zustand
 * to simulate the backend). Holds the signed-in user and exposes login/logout.
 * State is kept in memory only for this dummy-data phase.
 */

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { authenticate, getUserById } from '@/services/api';
import type { User, UserRole } from '@/types';

/** The dashboard each role lands on after login. */
export const HOME_ROUTE: Record<UserRole, string> = {
  admin: '/(admin)/dashboard',
  caretaker: '/(caretaker)/dashboard',
  resident: '/(resident)/dashboard',
  technician: '/(technician)/dashboard',
  public: '/(resident)/dashboard',
};

interface AuthContextValue {
  user: User | null;
  isAuthenticating: boolean;
  /** Resolves to the authenticated user, or null on bad credentials. */
  login: (email: string, password: string) => Promise<User | null>;
  logout: () => void;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const login = useCallback(async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      const result = await authenticate(email, password);
      if (result) setUser(result);
      return result;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const logout = useCallback(() => setUser(null), []);

  const reloadProfile = useCallback(async () => {
    if (user?.id) {
      const updated = await getUserById(user.id);
      if (updated) setUser(updated);
    }
  }, [user?.id]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticating, login, logout, reloadProfile }),
    [user, isAuthenticating, login, logout, reloadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
