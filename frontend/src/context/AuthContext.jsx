import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setAuthToken, setUnauthorizedHandler } from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    setAuthToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  };

  const bootstrapAdmin = async ({ email, password, name }) => {
    const response = await api.post('/auth/bootstrap', { email, password, name });
    setAuthToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  };

  return (
    <AuthContext.Provider value={{ user, login, bootstrapAdmin, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
