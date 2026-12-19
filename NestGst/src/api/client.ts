import { Platform } from 'react-native';

const DEFAULT_BASE_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3500/api'
    : 'http://localhost:3500/api';

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

async function request<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${DEFAULT_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const authAPI = {
  login: (email: string, password: string) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  verify2FA: (pendingToken: string, code: string) =>
    request('/auth/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ pendingToken, code }),
    }),
  register: (payload: Record<string, unknown>) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request('/auth/me'),
};

export const billingAPI = {
  plans: () => request('/billing/plans'),
  current: () => request('/billing/current'),
  createOrder: (plan: string, isYearly = false) =>
    request('/billing/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan, isYearly }),
    }),
  verifyPayment: (payload: Record<string, unknown>) =>
    request('/billing/verify-payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const tenantAPI = {
  getProfile: () => request('/tenant/profile'),
  updateProfile: (payload: Record<string, unknown>) =>
    request('/tenant/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const gstAPI = {
  dashboard: () => request('/gst/dashboard'),
  invoices: (limit = 25) => request(`/gst/invoices?limit=${limit}`),
  createInvoice: (payload: Record<string, unknown>) =>
    request('/gst/invoices', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const posAPI = {
  quickItems: (q?: string) =>
    request(`/pos/quick-items${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  checkout: (payload: Record<string, unknown>) =>
    request('/pos/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  currentShift: () => request('/pos/shifts/current'),
  openShift: (openingCash = 0) =>
    request('/pos/shifts/open', {
      method: 'POST',
      body: JSON.stringify({ openingCash }),
    }),
  closeShift: (actualCash?: number) =>
    request('/pos/shifts/close', {
      method: 'POST',
      body: JSON.stringify({ actualCash }),
    }),
};

export const khataAPI = {
  summary: () => request('/khata/summary'),
  recordPayment: (customerId: string, amount: number, mode = 'UPI') =>
    request(`/khata/customers/${customerId}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount, mode }),
    }),
};

export const salesAPI = {
  customers: () => request('/sales/customers?limit=50'),
  createCustomer: (payload: Record<string, unknown>) =>
    request('/sales/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const inventoryAPI = {
  products: (q?: string) =>
    request(`/inventory/products?limit=100${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  createProduct: (payload: Record<string, unknown>) =>
    request('/inventory/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adjustStock: (id: string, adjustment: number, reason: string) =>
    request(`/inventory/products/${id}/adjust-stock`, {
      method: 'POST',
      body: JSON.stringify({ adjustment, reason }),
    }),
  lowStock: () => request('/inventory/low-stock'),
  summary: () => request('/inventory/summary'),
};

export const purchaseAPI = {
  orders: () => request('/purchase/orders?limit=30'),
  createOrder: (payload: Record<string, unknown>) =>
    request('/purchase/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  receiveOrder: (id: string) =>
    request(`/purchase/orders/${id}/receive`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  bills: () => request('/purchase/bills?limit=30'),
  vendors: () => request('/purchase/vendors?limit=50'),
  createVendor: (payload: Record<string, unknown>) =>
    request('/purchase/vendors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const expensesAPI = {
  list: () => request('/expenses'),
  create: (payload: Record<string, unknown>) =>
    request('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    request(`/expenses/${id}`, {
      method: 'DELETE',
    }),
};
