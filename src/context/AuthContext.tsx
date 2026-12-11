import React, { createContext, useContext, useState } from 'react';
import type { PublicUser, UserAccount } from '../types';

const USERS_STORAGE_KEY = 'bw_users_v1';
const SESSION_STORAGE_KEY = 'bw_session_v1';

const DEFAULT_USERS: UserAccount[] = [
  {
    username: 'admin',
    password: 'admin123',
    fullName: 'Admin Warehouse',
    role: 'Warehouse Manager',
  },
  {
    username: 'supervisor',
    password: 'butcher2026',
    fullName: 'Supervisor Butcher',
    role: 'Butcher Supervisor',
  },
  {
    username: 'operator',
    password: 'operator123',
    fullName: 'Operator Produksi',
    role: 'Warehouse Operator',
  },
];

interface AuthContextValue {
  user: PublicUser | null;
  login: (username: string, password: string, rememberMe: boolean) => { ok: boolean; error?: string };
  register: (username: string, password: string, fullName: string, role: string) => { ok: boolean; error?: string };
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return DEFAULT_USERS;
    const parsed = JSON.parse(raw) as UserAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_USERS;
    return parsed;
  } catch {
    return DEFAULT_USERS;
  }
}

function loadSessionUser(): PublicUser | null {
  try {
    const fromLocal = localStorage.getItem(SESSION_STORAGE_KEY);
    const fromSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
    const raw = fromLocal ?? fromSession;
    if (!raw) return null;
    return JSON.parse(raw) as PublicUser;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserAccount[]>(loadStoredUsers);
  const [user, setUser] = useState<PublicUser | null>(loadSessionUser);

  const login = (username: string, password: string, rememberMe: boolean) => {
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      return { ok: false, error: 'Username dan password wajib diisi.' };
    }
    const found = users.find(
      (u) => u.username.toLowerCase() === cleanUser && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Username atau password tidak valid.' };
    }
    const publicUser: PublicUser = {
      username: found.username,
      fullName: found.fullName,
      role: found.role,
    };
    setUser(publicUser);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    if (rememberMe) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(publicUser));
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(publicUser));
    }
    return { ok: true };
  };

  const register = (username: string, password: string, fullName: string, role: string) => {
    const cleanUser = username.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (cleanUser.length < 3) {
      return { ok: false, error: 'Username minimal 3 karakter.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password minimal 6 karakter.' };
    }
    if (!cleanName) {
      return { ok: false, error: 'Nama lengkap wajib diisi.' };
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
      return { ok: false, error: 'Username sudah terdaftar. Gunakan username lain.' };
    }

    const newAccount: UserAccount = {
      username: cleanUser,
      password,
      fullName: cleanName,
      role: role.trim() || 'Warehouse Staff',
    };
    const nextUsers = [...users, newAccount];
    setUsers(nextUsers);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(nextUsers));

    const publicUser: PublicUser = {
      username: newAccount.username,
      fullName: newAccount.fullName,
      role: newAccount.role,
    };
    setUser(publicUser);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(publicUser));
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
