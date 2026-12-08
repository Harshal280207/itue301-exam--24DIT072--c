import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

// Read persisted auth state safely from localStorage on initial load
const loadInitialAuth = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (err) {
    console.error('Failed to parse auth from localStorage:', err);
  }
  return { user: null, token: null, role: null };
};

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(loadInitialAuth);

  // Save user, token, and role in state + localStorage on login
  const login = (user, token) => {
    const nextAuth = {
      user,
      token,
      role: user?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  };

  // Clear auth state + localStorage on logout or 401
  const logout = () => {
    const emptyAuth = { user: null, token: null, role: null };
    setAuth(emptyAuth);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
