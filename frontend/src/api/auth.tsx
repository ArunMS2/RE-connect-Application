import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Bdm } from './client';

interface AuthState {
  role: 'bdm' | 'manager' | null;
  bdm: Bdm | null;
  login: (role: 'bdm' | 'manager', bdm: Bdm | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<'bdm' | 'manager' | null>(() => (localStorage.getItem('role') as any) || null);
  const [bdm, setBdm] = useState<Bdm | null>(() => {
    const raw = localStorage.getItem('bdm');
    return raw ? JSON.parse(raw) : null;
  });

  useEffect(() => {
    if (role) localStorage.setItem('role', role);
    else localStorage.removeItem('role');
  }, [role]);

  useEffect(() => {
    if (bdm) localStorage.setItem('bdm', JSON.stringify(bdm));
    else localStorage.removeItem('bdm');
  }, [bdm]);

  const login = (r: 'bdm' | 'manager', b: Bdm | null) => {
    setRole(r);
    setBdm(b);
  };
  const logout = () => {
    setRole(null);
    setBdm(null);
  };

  return <AuthContext.Provider value={{ role, bdm, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
