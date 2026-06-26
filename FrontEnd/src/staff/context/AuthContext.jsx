import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import staffApi from '../utils/staffApi';

const AuthContext = createContext(null);
const TOKEN_KEY  = 'staffToken';

export const StaffAuthProvider = ({ children }) => {
  const [staff,   setStaff]   = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try { await staffApi.post('/auth/logout'); } catch { /* ignore */ }
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setStaff(null);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
    if (!token) { setLoading(false); return; }
    staffApi.get('/auth/me')
      .then((res) => setStaff(res.data))
      .catch(() => { sessionStorage.removeItem(TOKEN_KEY); localStorage.removeItem(TOKEN_KEY); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('staff:sessionExpired', handler);
    return () => window.removeEventListener('staff:sessionExpired', handler);
  }, [logout]);

  const login = async (email, password, rememberMe) => {
    const res = await staffApi.post('/auth/login', { email, password, rememberMe });
    const { accessToken } = res.data;
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, accessToken);
    const meRes = await staffApi.get('/auth/me');
    setStaff(meRes.data);
    return meRes.data;
  };

  return (
    <AuthContext.Provider value={{ staff, loading, login, logout, setStaff }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useStaffAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useStaffAuth must be used within StaffAuthProvider');
  return ctx;
};
