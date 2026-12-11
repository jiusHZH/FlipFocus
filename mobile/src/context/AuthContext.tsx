import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { ApiError, apiRequest, DEFAULT_API_URL, setApiBaseUrl, setAuthToken, setUnauthorizedHandler } from '../api/client';
import { AuthResponse, User } from '../types';
import { storage } from '../utils/storage';

const TOKEN_KEY = 'flipfocus.auth.token';
const API_URL_KEY = 'flipfocus.api.url';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  actionLoading: boolean;
  bootstrapError: string;
  apiUrl: string;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateApiUrl: (value: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [bootstrapError, setBootstrapError] = useState('');
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await storage.remove(TOKEN_KEY);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession();
    });
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const [savedUrl, savedToken] = await Promise.all([storage.get(API_URL_KEY), storage.get(TOKEN_KEY)]);
      if (!active) return;
      const resolvedUrl = savedUrl || DEFAULT_API_URL;
      setApiUrl(resolvedUrl);
      setApiBaseUrl(resolvedUrl);
      setAuthToken(savedToken);
      if (!savedToken) {
        setLoading(false);
        return;
      }
      try {
        const result = await apiRequest<{ user: User }>('/auth/me');
        if (active) setUser(result.user);
      } catch (error) {
        if (!active) return;
        setBootstrapError(error instanceof Error ? error.message : 'Unable to restore your session.');
        if (!(error instanceof ApiError) || error.status === 401) {
          await clearSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const authenticate = useCallback(async (path: string, body: object) => {
    setActionLoading(true);
    setBootstrapError('');
    try {
      const result = await apiRequest<AuthResponse>(path, { method: 'POST', body, auth: false });
      setAuthToken(result.token);
      await storage.set(TOKEN_KEY, result.token);
      setUser(result.user);
    } finally {
      setActionLoading(false);
    }
  }, []);

  const signIn = useCallback(
    (email: string, password: string) => authenticate('/auth/login', { email, password }),
    [authenticate],
  );

  const register = useCallback(
    (name: string, email: string, password: string) => authenticate('/auth/register', { name, email, password }),
    [authenticate],
  );

  const updateApiUrl = useCallback(async (value: string) => {
    const normalized = value.trim().replace(/\/$/, '');
    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      throw new Error('Enter a complete API URL, for example http://192.168.1.10:4000/api.');
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('The API URL must start with http:// or https://.');
    }
    setApiBaseUrl(normalized);
    setApiUrl(normalized);
    await storage.set(API_URL_KEY, normalized);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      actionLoading,
      bootstrapError,
      apiUrl,
      signIn,
      register,
      signOut: clearSession,
      updateApiUrl,
    }),
    [user, loading, actionLoading, bootstrapError, apiUrl, signIn, register, clearSession, updateApiUrl],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
