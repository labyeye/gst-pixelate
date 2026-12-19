import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3500/api",
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("nestgst_access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem("nestgst_refresh_token");
        if (!refreshToken) throw new Error("No refresh token");
        const res: any = await api.post("/auth/refresh", { refreshToken });
        localStorage.setItem("nestgst_access_token", res.accessToken);
        localStorage.setItem("nestgst_refresh_token", res.refreshToken);
        original.headers.Authorization = `Bearer ${res.accessToken}`;
        return api(original);
      } catch {
        localStorage.removeItem("nestgst_access_token");
        localStorage.removeItem("nestgst_refresh_token");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error.response?.data || error);
  },
);

export default api;

export const authAPI = {
  login: (data: any) => api.post("/auth/login", data),
  register: (data: any) => api.post("/auth/register", data),
  verifyOTP: (data: any) => api.post("/auth/verify-otp", data),
  logout: (refreshToken: string) => api.post("/auth/logout", { refreshToken }),
  me: () => api.get("/auth/me"),
};

export const gstAPI = {
  getDashboard: () => api.get("/gst/dashboard"),
  getInvoices: (params?: any) => api.get("/gst/invoices", { params }),
  getInvoice: (id: string) => api.get(`/gst/invoices/${id}`),
  createInvoice: (data: any) => api.post("/gst/invoices", data),
  getGSTR1: (period: string, fy: string) =>
    api.get(`/gst/gstr1?period=${period}&fy=${fy}`),
  getGSTR3B: (period: string, fy: string) =>
    api.get(`/gst/gstr3b?period=${period}&fy=${fy}`),
};

export const tenantAPI = {
  getProfile: () => api.get("/tenant/profile"),
  updateProfile: (data: any) => api.put("/tenant/profile", data),
  getBranches: () => api.get("/tenant/branches"),
  createBranch: (data: any) => api.post("/tenant/branches", data),
  completeOnboarding: () => api.post("/tenant/onboarding/complete"),
};

export const adminAPI = {
  getTenants: (params?: any) => api.get("/super-admin/tenants", { params }),
  suspendTenant: (id: string) => api.post(`/super-admin/tenants/${id}/suspend`),
  activateTenant: (id: string) =>
    api.post(`/super-admin/tenants/${id}/activate`),
  getAnalytics: () => api.get("/super-admin/analytics"),
};
