import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import adminApi from '../utils/adminApi';

const AuthContext = createContext(null);

const INACTIVITY_MS = 30 * 60 * 1000; // 30 min
const WARN_BEFORE   =  5 * 60 * 1000; // warn at 25 min

export function AuthProvider({ children }) {
  const [admin,          setAdmin]          = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [showTimeout,    setShowTimeout]    = useState(false);
  const warnTimer  = useRef(null);
  const logoutTimer = useRef(null);

  const clearTimers = () => {
    clearTimeout(warnTimer.current);
    clearTimeout(logoutTimer.current);
  };

  const doLogout = useCallback(async (expired = false) => {
    clearTimers();
    try { await adminApi.post('/auth/logout'); } catch {}
    sessionStorage.removeItem('adminToken');
    localStorage.removeItem('adminToken');
    setAdmin(null);
    setShowTimeout(false);
    if (expired) window.location.replace('/admin/login?reason=timeout');
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (!admin) return;
    setShowTimeout(false);
    clearTimers();
    warnTimer.current  = setTimeout(() => setShowTimeout(true), INACTIVITY_MS - WARN_BEFORE);
    logoutTimer.current = setTimeout(() => doLogout(true), INACTIVITY_MS);
  }, [admin, doLogout]);

  // Inactivity tracking
  useEffect(() => {
    if (!admin) return;
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(e => window.addEventListener(e, resetInactivityTimer, { passive: true }));
    resetInactivityTimer();
    return () => {
      clearTimers();
      events.forEach(e => window.removeEventListener(e, resetInactivityTimer));
    };
  }, [admin, resetInactivityTimer]);

  // Session expired event from API interceptor
  useEffect(() => {
    const handler = () => doLogout(true);
    window.addEventListener('admin:sessionExpired', handler);
    return () => window.removeEventListener('admin:sessionExpired', handler);
  }, [doLogout]);

  // Boot: restore session from token
  useEffect(() => {
    const token = sessionStorage.getItem('adminToken') || localStorage.getItem('adminToken');
    if (!token) { setLoading(false); return; }
    adminApi.get('/auth/me')
      .then(res => setAdmin(res.data))
      .catch(() => {
        sessionStorage.removeItem('adminToken');
        localStorage.removeItem('adminToken');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password, rememberMe) => {
    const res = await adminApi.post('/auth/login', { email, password, rememberMe });
    const { accessToken } = res.data;
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('adminToken', accessToken);
    // Fetch full profile including permissions
    const meRes = await adminApi.get('/auth/me');
    setAdmin(meRes.data);
    return meRes.data;
  };

  return (
    <AuthContext.Provider value={{ admin, loading, showTimeout, login, logout: doLogout, stayLoggedIn: resetInactivityTimer }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
