import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workerProfile, setWorkerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!localStorage.getItem('skilllink_token')) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('skilllink_token');
    if (!token) {
      setUser(null);
      setWorkerProfile(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setWorkerProfile(data.workerProfile || null);
      await refreshNotifications();
    } catch {
      localStorage.removeItem('skilllink_token');
      setUser(null);
      setWorkerProfile(null);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const setSession = (payload) => {
    localStorage.setItem('skilllink_token', payload.token);
    setUser(payload.user);
    setWorkerProfile(payload.workerProfile || null);
    refreshNotifications();
  };

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setSession(data);
    return data;
  };

  const registerCustomer = async (payload) => {
    const { data } = await api.post('/auth/register/customer', payload);
    setSession(data);
    return data;
  };

  const registerWorker = async (payload) => {
    const { data } = await api.post('/auth/register/worker', payload);
    setSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('skilllink_token');
    setUser(null);
    setWorkerProfile(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workerProfile,
        setWorkerProfile,
        loading,
        unreadNotifications,
        refreshNotifications,
        refreshMe,
        login,
        registerCustomer,
        registerWorker,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
