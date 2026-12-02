import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SESSION_STORAGE_KEY } from '../config/apiConfig';
import { authService } from '../services/authService';
import { tokenStore } from '../services/tokenStore';
import {
  AuthResponse,
  InitialAdminSetupRequest,
  LoginRequest,
  StudentRegisterRequest,
  User,
} from '../types/lms';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  loginStudent: (req: Omit<LoginRequest, 'expectedRole'>) => Promise<User>;
  loginAdmin: (req: Omit<LoginRequest, 'expectedRole'>) => Promise<User>;
  registerStudent: (req: StudentRegisterRequest) => Promise<User>;
  setupInitialAdmin: (req: InitialAdminSetupRequest) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Clean up any legacy localStorage token from earlier versions
  useEffect(() => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const applySession = useCallback((auth: AuthResponse): User => {
    tokenStore.setToken(auth.token);
    setToken(auth.token);
    setUser(auth.user);
    return auth.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clearToken();
    setUser(null);
    setToken(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = tokenStore.getToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const freshUser = await authService.getCurrentUser();
      setUser(freshUser);
      setToken(activeToken);
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  const loginStudent = useCallback(
    async (req: Omit<LoginRequest, 'expectedRole'>): Promise<User> => {
      const res = await authService.loginStudent(req);
      return applySession(res);
    },
    [applySession]
  );

  const loginAdmin = useCallback(
    async (req: Omit<LoginRequest, 'expectedRole'>): Promise<User> => {
      const res = await authService.loginAdmin(req);
      return applySession(res);
    },
    [applySession]
  );

  const registerStudent = useCallback(
    async (req: StudentRegisterRequest): Promise<User> => {
      const res = await authService.registerStudent(req);
      return applySession(res);
    },
    [applySession]
  );

  const setupInitialAdmin = useCallback(
    async (req: InitialAdminSetupRequest): Promise<User> => {
      const res = await authService.setupInitialAdmin(req);
      return applySession(res);
    },
    [applySession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        loginStudent,
        loginAdmin,
        registerStudent,
        setupInitialAdmin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
