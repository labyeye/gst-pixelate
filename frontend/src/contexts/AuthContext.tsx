import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import api from "@/services/api";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantId: string;
}

interface Tenant {
  _id: string;
  companyName: string;
  gstin?: string;
  gstType?: string;
  industryProfile?: string;
  upiId?: string;
  upiName?: string;
  state: string;
  plan: string;
  settings?: Record<string, unknown>;
}

interface AuthContextType {
  user: User | null;
  tenant: Tenant | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{
    success: boolean;
    requires2FA?: boolean;
    pendingToken?: string;
    error?: string;
  }>;
  completeLogin: (userData: User, accessToken: string, tenantData?: Tenant | null) => void;
  logout: () => void;
  refreshTenant: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("nestgst_token"),
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      api
        .get("/auth/me")
        .then((r) => {
          setUser(r.data.user ?? r.data);
          setTenant(r.data.tenant ?? null);
        })
        .catch(() => {
          localStorage.removeItem("nestgst_token");
          setToken(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const completeLogin = (userData: User, t: string, tenantData?: Tenant | null) => {
    localStorage.setItem("nestgst_token", t);
    api.defaults.headers.common["Authorization"] = `Bearer ${t}`;
    setToken(t);
    setUser(userData);
    setTenant(tenantData ?? (userData as unknown as { tenant?: Tenant })?.tenant ?? null);
  };

  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (data.requires2FA) {
        return { success: false, requires2FA: true, pendingToken: data.pendingToken };
      }
      const t = data.accessToken || data.token;
      completeLogin(data.user, t, data.user?.tenant ?? null);
      return { success: true };
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Login failed";
      return { success: false, error: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem("nestgst_token");
    delete api.defaults.headers.common["Authorization"];
    setToken(null);
    setUser(null);
    setTenant(null);
  };

  const refreshTenant = async () => {
    try {
      const r = await api.get("/auth/me");
      setUser(r.data.user ?? r.data);
      setTenant(r.data.tenant ?? null);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        completeLogin,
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
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
