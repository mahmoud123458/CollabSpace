import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAdmin: boolean;
  isPM: boolean;
  isMember: boolean;
  login: (credentials: { email: string; password: string; remember?: boolean }) => Promise<void>;
  register: (payload: any) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  setDirectAuth: (token: string, user?: User) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateUserLocally: (updated: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('collabspace_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    try {
      const res = await api.getMe();
      if (res && res.data) {
        setUser(res.data.user || res.data);
      }
    } catch (err) {
      console.warn('Failed to load profile:', err);
      // If unauthorized, token is already cleared in api.ts
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [token]);

  const login = async (credentials: { email: string; password: string; remember?: boolean }) => {
    setLoading(true);
    try {
      const res = await api.login(credentials);
      if (res && res.data && res.data.token) {
        api.setToken(res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const res = await api.getSocialRedirect('google');
      if (res?.data?.authorization_url) {
        window.location.href = res.data.authorization_url;
      } else {
        throw new Error('Google authorization URL not returned');
      }
    } finally {
      setLoading(false);
    }
  };

  const setDirectAuth = async (newToken: string, directUser?: User) => {
    api.setToken(newToken);
    setToken(newToken);
    if (directUser) {
      setUser(directUser);
    } else {
      await fetchProfile();
    }
  };

  const register = async (payload: any) => {
    setLoading(true);
    try {
      const res = await api.register(payload);
      if (res && res.data && res.data.token) {
        api.setToken(res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await api.logout();
    } finally {
      setUser(null);
      setToken(null);
      setLoading(false);
    }
  };

  const refreshProfile = async () => {
    await fetchProfile();
  };

  const updateUserLocally = (updated: Partial<User>) => {
    setUser(prev => (prev ? { ...prev, ...updated } : null));
  };

  const roles = user?.roles || [];
  const isAdmin = roles.includes('Administrator');
  const isPM = isAdmin || roles.includes('Project Manager');
  const isMember = roles.includes('Team Member') || (!isAdmin && !isPM);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAdmin,
        isPM,
        isMember,
        login,
        register,
        loginWithGoogle,
        setDirectAuth,
        logout,
        refreshProfile,
        updateUserLocally,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
