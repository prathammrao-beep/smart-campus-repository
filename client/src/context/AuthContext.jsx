import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getStoredToken } from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('itstime_user') || sessionStorage.getItem('itstime_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(getStoredToken);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const persistSession = (newToken, newUser, rememberMe = true) => {
    localStorage.removeItem('itstime_token');
    localStorage.removeItem('itstime_user');
    sessionStorage.removeItem('itstime_token');
    sessionStorage.removeItem('itstime_user');

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('itstime_token', newToken);
    storage.setItem('itstime_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const clearSession = useCallback(() => {
    localStorage.removeItem('itstime_token');
    localStorage.removeItem('itstime_user');
    sessionStorage.removeItem('itstime_token');
    sessionStorage.removeItem('itstime_user');
    setToken('');
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      const storage = localStorage.getItem('itstime_token') ? localStorage : sessionStorage;
      storage.setItem('itstime_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [clearSession]);

  const login = async ({ email, password, rememberMe = true, expectedRole }) => {
    const { data } = await api.post('/auth/login', {
      email,
      password,
      rememberMe,
      expectedRole,
    });
    persistSession(data.token, data.user, rememberMe);
    return data.user;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await api.post('/auth/logout');
      }
    } catch {
      // Proceed clearing local state regardless
    } finally {
      clearSession();
    }
  };

  const updateUser = (updated) => {
    setUser(updated);
    const storage = localStorage.getItem('itstime_token') ? localStorage : sessionStorage;
    storage.setItem('itstime_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        isStudent: user?.role === 'student',
        login,
        logout,
        updateUser,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
