import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('protech_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        api.defaults.headers.common['Authorization'] = `Bearer ${parsed.token}`;
      }
    } catch {
      localStorage.removeItem('protech_user');
    } finally {
      setLoading(false);
    }
  }, []);

  const setAuthUser = (userData) => {
    setUser(userData);
    localStorage.setItem('protech_user', JSON.stringify(userData));
    api.defaults.headers.common['Authorization'] = `Bearer ${userData.token}`;
  };

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAuthUser(data);
    navigate('/dashboard');
  }, [navigate]);

  const register = useCallback(async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    setAuthUser(data);
    navigate('/dashboard');
  }, [navigate]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('protech_user');
    delete api.defaults.headers.common['Authorization'];
    navigate('/login');
  }, [navigate]);

  // Update user data in context (after profile update)
  const updateUser = useCallback((updatedData) => {
    const newUser = { ...user, ...updatedData };
    setUser(newUser);
    localStorage.setItem('protech_user', JSON.stringify(newUser));
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
