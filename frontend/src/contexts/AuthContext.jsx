import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refreshTimerRef = useRef(null);

  const clearSession = useCallback(() => {
    setUser(null);
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const scheduleRefresh = useCallback(() => {
    // Refresh 1 minute before access token expiry (14 min)
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          scheduleRefresh();
        } else {
          clearSession();
        }
      } catch {
        clearSession();
      }
    }, 14 * 60 * 1000);
  }, [clearSession]);

  // Try to restore session on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setUser({
            id: data.id,
            email: data.email,
            role: data.role,
            fullName: data.full_name || '',
            displayName: data.display_name || data.email?.split('@')[0],
            isAuthenticated: true,
          });
          scheduleRefresh();
        }
      } catch {
        // No active session
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [scheduleRefresh]);

  const login = useCallback(async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Login failed');

    setUser({
      id: data.user_id,
      email: data.email,
      role: data.role,
      isAuthenticated: true,
      displayName: data.email.split('@')[0],
    });
    scheduleRefresh();

    // Fetch full profile
    try {
      const meRes = await fetch('/api/auth/me', { credentials: 'include' });
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(prev => ({
          ...prev,
          fullName: me.full_name || '',
          displayName: me.display_name || prev.displayName,
        }));
      }
    } catch { /* ok */ }

    return data;
  }, [scheduleRefresh]);

  const register = useCallback(async (email, password, fullName = '') => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Registration failed');

    setUser({
      id: data.user_id,
      email: data.email,
      role: data.role,
      fullName: fullName,
      displayName: fullName || data.email.split('@')[0],
      isAuthenticated: true,
    });
    scheduleRefresh();
    return data;
  }, [scheduleRefresh]);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch { /* ok */ }
    clearSession();
  }, [clearSession]);

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user?.isAuthenticated,
    isAdmin: user?.role === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
