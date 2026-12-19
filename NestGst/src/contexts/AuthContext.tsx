import React, { createContext, useContext, useState } from 'react';
import { authAPI, setApiToken } from '../api/client';

export interface TenantInfo {
  _id: string;
  companyName: string;
  gstin?: string;
  gstType?: string;
  industryProfile?: string;
  upiId?: string;
  state?: string;
}

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextValue {
  user: UserInfo | null;
  tenant: TenantInfo | null;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{
    success: boolean;
    requires2FA?: boolean;
    pendingToken?: string;
    error?: string;
  }>;
  completeLogin: (userData: UserInfo, token: string, tenantData?: TenantInfo | null) => void;
  register: (
    payload: Record<string, unknown>,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshTenant: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);

  const completeLogin = (userData: UserInfo, token: string, tenantData?: TenantInfo | null) => {
    setApiToken(token);
    setUser(userData);
    setTenant(tenantData || null);
  };

  const login = async (email: string, password: string) => {
    try {
      const data = await authAPI.login(email, password);
      if (data.requires2FA) {
        return { success: false, requires2FA: true, pendingToken: data.pendingToken };
      }
      const token = data.accessToken || data.token;
      completeLogin(data.user, token, data.user?.tenant || null);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Login failed' };
    }
  };

  const register = async (payload: Record<string, unknown>) => {
    try {
      await authAPI.register(payload);
      return await login(
        String(payload.email || ''),
        String(payload.password || ''),
      );
    } catch (err: any) {
      return { success: false, error: err.message || 'Registration failed' };
    }
  };

  const logout = () => {
    setApiToken(null);
    setUser(null);
    setTenant(null);
  };

  const refreshTenant = async () => {
    try {
      const data = await authAPI.me();
      setUser(data.user ?? data);
      setTenant(data.tenant ?? null);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        isAuthenticated: !!user,
        login,
        completeLogin,
        register,
        logout,
        refreshTenant,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
