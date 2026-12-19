import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

const token = localStorage.getItem("nestgst_token");
if (token) api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

export const authAPI = {
  login: (d: { email: string; password: string }) => api.post("/auth/login", d),
  verify2FA: (pendingToken: string, code: string) =>
    api.post("/auth/2fa/verify", { pendingToken, code }),
  register: (d: Record<string, string>) => api.post("/auth/register", d),
  me: () => api.get("/auth/me"),
};

export const tenantAPI = {
  getProfile: () => api.get("/tenant/profile"),
  updateProfile: (d: Record<string, unknown>) => api.put("/tenant/profile", d),
  validateGstin: (gstin: string) => api.get(`/tenant/validate-gstin/${gstin}`),
};

export const gstAPI = {
  dashboard: () => api.get("/gst/dashboard"),
  invoices: (p?: Record<string, unknown>) =>
    api.get("/gst/invoices", { params: p }),
  invoice: (id: string) => api.get(`/gst/invoices/${id}`),
  createInvoice: (d: Record<string, unknown>) => api.post("/gst/invoices", d),
  updateStatus: (id: string, status: string, cancelledReason?: string) =>
    api.put(`/gst/invoices/${id}/status`, { status, cancelledReason }),
  convertDocument: (id: string, d?: Record<string, unknown>) =>
    api.post(`/gst/invoices/${id}/convert`, d || {}),
  generateEinvoice: (id: string) => api.post(`/gst/invoices/${id}/einvoice`),
  generateEwaybill: (id: string, d: Record<string, unknown>) =>
    api.post(`/gst/invoices/${id}/ewaybill`, d),
  getThermalReceipt: (id: string) => api.get(`/gst/invoices/${id}/thermal`),
  addPayment: (id: string, d: Record<string, unknown>) =>
    api.post(`/gst/invoices/${id}/payment`, d),
  customers: (q?: string) => api.get("/gst/customers", { params: { q } }),
  gstr1: (period: string, fy: string) =>
    api.get("/gst/gstr1", { params: { period, fy } }),
  gstr3b: (period: string, fy: string) =>
    api.get("/gst/gstr3b", { params: { period, fy } }),
  outstanding: () => api.get("/gst/outstanding"),
  exportInvoices: (params?: Record<string, string>) =>
    api.get("/gst/invoices/export", { params, responseType: "blob" }),
  downloadPdf: (id: string) =>
    api.get(`/gst/invoices/${id}/pdf`, { responseType: "blob" }),
};

export const purchaseAPI = {
  bills: (p?: Record<string, unknown>) =>
    api.get("/purchase/bills", { params: p }),
  createBill: (d: Record<string, unknown>) => api.post("/purchase/bills", d),
  vendors: (q?: string) => api.get("/purchase/vendors", { params: { q } }),
  createVendor: (d: Record<string, unknown>) =>
    api.post("/purchase/vendors", d),
};

export const salesAPI = {
  orders: (p?: Record<string, unknown>) =>
    api.get("/sales/orders", { params: p }),
  listCustomers: (q?: string, page = 1) =>
    api.get("/sales/customers", { params: { q, page, limit: 50 } }),
  createCustomer: (d: Record<string, unknown>) =>
    api.post("/sales/customers", d),
};

export const tallyAPI = {
  // Config — each client saves their own Tally host/port/company
  getConfig: () => api.get("/tally/config"),
  saveConfig: (d: {
    host: string;
    port: number;
    companyName: string;
    enabled: boolean;
  }) => api.put("/tally/config", d),

  // Connection
  ping: () => api.get("/tally/ping"),
  companies: () => api.get("/tally/companies"),
  ledgers: () => api.get("/tally/ledgers"),
  vouchers: (from: string, to: string) =>
    api.get("/tally/vouchers", { params: { from, to } }),

  // Sync
  pushInvoices: (invoiceIds?: string[]) =>
    api.post("/tally/push-invoices", { invoiceIds }),
  pushPurchaseBills: (billIds?: string[]) =>
    api.post("/tally/push-purchase-bills", { billIds }),
  syncCustomers: () => api.post("/tally/sync-customers"),
  syncStatus: () => api.get("/tally/sync-status"),
};

export const reportsAPI = {
  summary: (p?: Record<string, unknown>) =>
    api.get("/reports/summary", { params: p }),
  topCustomers: (p?: Record<string, unknown>) =>
    api.get("/reports/top-customers", { params: p }),
  topProducts: (p?: Record<string, unknown>) =>
    api.get("/reports/top-products", { params: p }),

  // Sales
  salesRegister: (p?: Record<string, unknown>) =>
    api.get("/reports/sales-register", { params: p }),
  customerSales: (p?: Record<string, unknown>) =>
    api.get("/reports/customer-sales", { params: p }),
  stateWise: (p?: Record<string, unknown>) =>
    api.get("/reports/state-wise", { params: p }),

  // Purchase
  purchaseRegister: (p?: Record<string, unknown>) =>
    api.get("/reports/purchase-register", { params: p }),
  vendorPurchase: (p?: Record<string, unknown>) =>
    api.get("/reports/vendor-purchase", { params: p }),

  // GST
  hsnSummary: (p?: Record<string, unknown>) =>
    api.get("/reports/hsn-summary", { params: p }),
  gstRateWise: (p?: Record<string, unknown>) =>
    api.get("/reports/gst-rate-wise", { params: p }),

  // Inventory
  stockSummary: (p?: Record<string, unknown>) =>
    api.get("/reports/stock-summary", { params: p }),

  // Finance
  pnl: (p?: Record<string, unknown>) =>
    api.get("/reports/pnl", { params: p }),
  paymentCollection: (p?: Record<string, unknown>) =>
    api.get("/reports/payment-collection", { params: p }),

  // Excel exports (blob)
  exportReport: (endpoint: string, p?: Record<string, unknown>) =>
    api.get(`/reports/${endpoint}`, { params: { ...p, export: "1" }, responseType: "blob" }),
};

export const usersAPI = {
  list: () => api.get("/users"),
  invite: (d: { name: string; email: string; role: string; branchId?: string }) => api.post("/users/invite", d),
  update: (id: string, d: { name?: string; role?: string; status?: string }) => api.put(`/users/${id}`, d),
  deactivate: (id: string) => api.delete(`/users/${id}`),
};

export const billingAPI = {
  plans: () => api.get("/billing/plans"),
  current: () => api.get("/billing/current"),
  createOrder: (d: { plan: string; isYearly: boolean }) => api.post("/billing/create-order", d),
  verifyPayment: (d: Record<string, unknown>) => api.post("/billing/verify-payment", d),
};

export const inventoryAPI = {
  products: (p?: Record<string, unknown>) =>
    api.get("/inventory/products", { params: p }),
  createProduct: (d: Record<string, unknown>) =>
    api.post("/inventory/products", d),
  updateProduct: (id: string, d: Record<string, unknown>) =>
    api.put(`/inventory/products/${id}`, d),
  deleteProduct: (id: string) => api.delete(`/inventory/products/${id}`),
  lowStock: () => api.get("/inventory/low-stock"),
  adjustStock: (id: string, adjustment: number, reason: string) =>
    api.post(`/inventory/products/${id}/adjust-stock`, { adjustment, reason }),
  movements: (p?: Record<string, unknown>) =>
    api.get("/inventory/movements", { params: p }),
  stockLedger: (productId: string) =>
    api.get(`/inventory/stock-ledger/${productId}`),
  categories: () => api.get("/inventory/categories"),
  createCategory: (d: Record<string, unknown>) =>
    api.post("/inventory/categories", d),
  updateCategory: (id: string, d: Record<string, unknown>) =>
    api.put(`/inventory/categories/${id}`, d),
  deleteCategory: (id: string) => api.delete(`/inventory/categories/${id}`),
  godowns: () => api.get("/inventory/godowns"),
  createGodown: (d: Record<string, unknown>) =>
    api.post("/inventory/godowns", d),
  updateGodown: (id: string, d: Record<string, unknown>) =>
    api.put(`/inventory/godowns/${id}`, d),
  deleteGodown: (id: string) => api.delete(`/inventory/godowns/${id}`),
  stockTransfer: (d: Record<string, unknown>) =>
    api.post("/inventory/stock-transfer", d),
  valuation: () => api.get("/inventory/valuation"),
  summary: () => api.get("/inventory/summary"),
};

export const purchaseOrderAPI = {
  list: (p?: Record<string, unknown>) =>
    api.get("/purchase/orders", { params: p }),
  get: (id: string) => api.get(`/purchase/orders/${id}`),
  create: (d: Record<string, unknown>) => api.post("/purchase/orders", d),
  updateStatus: (id: string, status: string) =>
    api.put(`/purchase/orders/${id}/status`, { status }),
  receive: (id: string, d: Record<string, unknown>) =>
    api.post(`/purchase/orders/${id}/receive`, d),
  convertToBill: (id: string, d: Record<string, unknown>) =>
    api.post(`/purchase/orders/${id}/convert-to-bill`, d),
};

export const posAPI = {
  quickItems: (q?: string, categoryId?: string) =>
    api.get("/pos/quick-items", { params: { q, categoryId } }),
  checkout: (d: Record<string, unknown>) => api.post("/pos/checkout", d),
  currentShift: () => api.get("/pos/shifts/current"),
  openShift: (openingCash: number) =>
    api.post("/pos/shifts/open", { openingCash }),
  closeShift: (actualCash?: number, notes?: string) =>
    api.post("/pos/shifts/close", { actualCash, notes }),
  shifts: () => api.get("/pos/shifts"),
};

export const khataAPI = {
  summary: () => api.get("/khata/summary"),
  customerLedger: (customerId: string) =>
    api.get(`/khata/customers/${customerId}`),
  recordPayment: (customerId: string, d: Record<string, unknown>) =>
    api.post(`/khata/customers/${customerId}/payment`, d),
};

export const expensesAPI = {
  list: (p?: Record<string, unknown>) => api.get("/expenses", { params: p }),
  create: (d: Record<string, unknown>) => api.post("/expenses", d),
  remove: (id: string) => api.delete(`/expenses/${id}`),
};

export const securityAPI = {
  sessions: () => api.get("/security/sessions"),
  revokeSession: (sid: string) => api.delete(`/security/sessions/${sid}`),
  revokeOtherSessions: () => api.delete("/security/sessions"),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post("/security/change-password", { currentPassword, newPassword }),
  setup2FA: () => api.post("/security/2fa/setup"),
  enable2FA: (code: string) => api.post("/security/2fa/enable", { code }),
  disable2FA: (password: string) => api.post("/security/2fa/disable", { password }),
  generateBackupCodes: () => api.post("/security/backup-codes"),
  auditLogs: (limit = 30) => api.get("/security/audit-logs", { params: { limit } }),
};

export default api;
