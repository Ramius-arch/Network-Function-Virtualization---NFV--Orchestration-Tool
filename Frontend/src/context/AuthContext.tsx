import { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';

interface DecodedToken {
  id: string;
  username: string;
  exp?: number;
}

interface AuthContextType {
  token: string | null;
  username: string | null;
  isGuest: boolean;
  login: (newToken: string) => void;
  loginAsGuest: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const createSandboxToken = (username: string): string => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      id: 'sandbox',
      username,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
    }),
  );
  return `${header}.${payload}.sandbox_session`;
};

const parseValidToken = (rawToken: string | null): DecodedToken | null => {
  if (!rawToken) return null;
  try {
    const decoded = jwtDecode<DecodedToken>(rawToken);
    if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!decoded.username) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem('token');
    if (!stored) return null;
    const valid = parseValidToken(stored);
    if (!valid) {
      localStorage.removeItem('token');
      return null;
    }
    return stored;
  });

  const decoded = useMemo(() => parseValidToken(token), [token]);

  useEffect(() => {
    if (token && decoded) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token, decoded]);

  const login = useCallback((newToken: string) => {
    setToken(newToken);
  }, []);

  const loginAsGuest = useCallback(() => {
    localStorage.setItem('atomic_env_mode', 'demo');
    setToken(createSandboxToken('sandbox_operator'));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      token: decoded ? token : null,
      username: decoded?.username ?? null,
      isGuest: decoded?.id === 'sandbox',
      login,
      loginAsGuest,
      logout,
    }),
    [token, decoded, login, loginAsGuest, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
