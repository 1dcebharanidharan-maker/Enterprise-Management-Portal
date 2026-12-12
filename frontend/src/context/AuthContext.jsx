import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import axiosInstance, { setAccessToken } from '../services/axiosInstance';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  // Access token stored in memory — never in localStorage
  const accessTokenRef = useRef(null);

  // Expose token getter/setter for axiosInstance interceptors
  const getToken  = useCallback(() => accessTokenRef.current, []);
  const setToken  = useCallback((t) => { accessTokenRef.current = t; }, []);

  // Try to restore session via refresh token cookie on app load
  useEffect(() => {
    (async () => {
      try {
        const res = await axiosInstance.post('/auth/refresh');
        accessTokenRef.current = res.data.data.accessToken;
        setAccessToken(accessTokenRef.current); // sync module-level token
        // Decode user from access token payload (no extra round-trip needed)
        const payload = JSON.parse(atob(accessTokenRef.current.split('.')[1]));
        setUser({ id: payload.id, email: payload.email, role: payload.role, role_id: payload.role_id });
      } catch {
        accessTokenRef.current = null;
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback((userData, token) => {
    accessTokenRef.current = token;
    setAccessToken(token); // sync module-level token for axios
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    try {
      await axiosInstance.post('/auth/logout');
    } catch { /* ignore */ }
    accessTokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, getToken, setToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
