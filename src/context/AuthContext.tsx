import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { sheetsApi } from '../lib/sheetsApi.js';

interface AuthContextValue {
  authenticated: boolean;
  signIn: (passcode: string) => Promise<{ error: string | null }>;
  signOut: () => void;
}

const SESSION_KEY = 'aid_admin_key';
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(
    () => Boolean(window.sessionStorage.getItem(SESSION_KEY))
  );

  const signIn = useCallback(async (passcode: string) => {
    try {
      await sheetsApi.getEnquiries(passcode);
      window.sessionStorage.setItem(SESSION_KEY, passcode);
      setAuthenticated(true);
      return { error: null };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Admin passcode was rejected.',
      };
    }
  }, []);

  const signOut = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY);
    setAuthenticated(false);
  }, []);

  const value = useMemo(() => ({ authenticated, signIn, signOut }), [authenticated, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
