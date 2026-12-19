import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { gstAPI, purchaseAPI, reportsAPI, inventoryAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import {
  FileText,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  IndianRupee,
  ShoppingCart,
  Package,
  ArrowRight,
  Zap,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

interface DashboardData {
  gstType?: string;
  industryProfile?: string;
  isGstEnabled?: boolean;
  todayTotal?: number;
  todayCash?: number;
  todayUpi?: number;
  todayBills?: number;
  totalKhataReceivable?: number;
  monthRevenue: number; monthGST: number;
  fyRevenue: number; fyGST: number;
  pendingReceivables: number; totalInvoices: number;
  draftInvoices: number; returnsFiled: number; returnsPending: number;
}
interface AgeingTotals { current: number; days30: number; days60: number; days90: number; over90: number; }
interface OutstandingData { totals: AgeingTotals; grandTotal: number; totalInvoices: number; }

interface RecentInvoice {
  _id: string; invoiceNumber: string; invoiceDate: string;
  totalAmount: number; status: string; paymentStatus: string;
  customerId?: { name: string };
}
interface RecentBill {
  _id: string; billNumber?: string; billDate: string;
  totalAmount: number; paymentStatus: string;
  vendorId?: { name: string };
}
interface MonthPoint { _id: { year: number; month: number }; revenue: number; gst: number; }
interface LowStockItem { _id: string; name: string; sku: string; stock: number; reorderLevel: number; unit: string; }

// ── Constants ─────────────────────────────────────────────────────────────────

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const STATUS_PILL: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SENT: "bg-blue-50 text-blue-700",
  PAID: "bg-green-50 text-green-700",
  PARTIALLY_PAID: "bg-yellow-50 text-yellow-700",
  OVERDUE: "bg-red-50 text-red-700",
  CANCELLED: "bg-gray-200 text-gray-500",
  UNPAID: "bg-orange-50 text-orange-700",
  PARTIAL: "bg-yellow-50 text-yellow-700",
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [outstanding, setOutstanding] = useState<OutstandingData | null>(null);
  const [outLoading, setOutLoading] = useState(true);

  const [monthly, setMonthly] = useState<MonthPoint[]>([]);
  const [chartLoading, setChartLoading] = useState(true);

  const [recentInvoices, setRecentInvoices] = useState<RecentInvoice[]>([]);
  const [invLoading, setInvLoading] = useState(true);

  const [recentBills, setRecentBills] = useState<RecentBill[]>([]);
  const [billLoading, setBillLoading] = useState(true);

  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);

  useEffect(() => {
    // All fetches in parallel
    gstAPI.dashboard()
      .then((r) => setData(r.data)).catch(console.error).finally(() => setLoading(false));

    gstAPI.outstanding()
      .then((r) => setOutstanding(r.data)).catch(console.error).finally(() => setOutLoading(false));

    const now = new Date();
    const fyStart = now.getMonth() >= 3
      ? new Date(now.getFullYear(), 3, 1)
      : new Date(now.getFullYear() - 1, 3, 1);

    reportsAPI.summary({ from: fyStart.toISOString().slice(0, 10), to: now.toISOString().slice(0, 10) })
      .then((r: any) => setMonthly(r.data?.monthly ?? []))
      .catch(console.error)
      .finally(() => setChartLoading(false));

    gstAPI.invoices({ limit: 6, page: 1, sort: "-invoiceDate" })
      .then((r: any) => setRecentInvoices(r.data?.invoices ?? r.data ?? []))
      .catch(console.error).finally(() => setInvLoading(false));

    purchaseAPI.bills({ limit: 6, sort: "-billDate" })
      .then((r: any) => setRecentBills(r.data?.bills ?? r.data ?? []))
      .catch(console.error).finally(() => setBillLoading(false));

    inventoryAPI.lowStock()
      .then((r: any) => setLowStock(r.data ?? [])).catch(() => {});
  }, []);

  const isGst = data?.isGstEnabled !== false;
  const stats = data
    ? isGst
      ? [
          { label: "This Month Revenue", value: formatCurrency(data.monthRevenue), sub: `GST: ${formatCurrency(data.monthGST)}`, icon: IndianRupee, color: "bg-[#024BAB]" },
          { label: "Today's Cash & UPI", value: formatCurrency((data.todayCash || 0) + (data.todayUpi || 0)), sub: `Cash ${formatCurrency(data.todayCash || 0)} • UPI ${formatCurrency(data.todayUpi || 0)}`, icon: TrendingUp, color: "bg-[#FA731C]" },
          { label: "Outstanding / Khata", value: formatCurrency(data.pendingReceivables || data.totalKhataReceivable || 0), sub: "Pending + partial", icon: Clock, color: "bg-[#024BAB]" },
          { label: "Total Invoices", value: String(data.totalInvoices), sub: `${data.draftInvoices} draft`, icon: FileText, color: "bg-[#FA731C]" },
          { label: "Returns Filed", value: String(data.returnsFiled), sub: "This FY", icon: CheckCircle, color: "bg-[#024BAB]" },
          { label: "Returns Pending", value: String(data.returnsPending), sub: "Action required", icon: AlertTriangle, color: "bg-[#FA731C]" },
        ]
      : [
          { label: "Today's Sales", value: formatCurrency(data.todayTotal || 0), sub: `${data.todayBills || 0} bills today`, icon: IndianRupee, color: "bg-[#024BAB]" },
          { label: "Today's Cash", value: formatCurrency(data.todayCash || 0), sub: "Counter cash drawer", icon: TrendingUp, color: "bg-[#FA731C]" },
          { label: "Today's UPI", value: formatCurrency(data.todayUpi || 0), sub: "Digital / QR", icon: CheckCircle, color: "bg-[#024BAB]" },
          { label: "Khata / Udhaar Due", value: formatCurrency(data.totalKhataReceivable || 0), sub: "Customer tabs", icon: Clock, color: "bg-[#FA731C]" },
          { label: "This Month Sales", value: formatCurrency(data.monthRevenue), sub: `${data.gstType || "NON_GST"} mode`, icon: FileText, color: "bg-[#024BAB]" },
          { label: "FY Total Sales", value: formatCurrency(data.fyRevenue), sub: `${data.totalInvoices} total bills`, icon: TrendingUp, color: "bg-[#FA731C]" },
        ]
    : [];

  const ageingBuckets = [
    { label: "Not Due", key: "current" as keyof AgeingTotals, color: "text-green-700", bg: "bg-green-50 border-green-200" },
    { label: "1–30 Days", key: "days30" as keyof AgeingTotals, color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200" },
    { label: "31–60 Days", key: "days60" as keyof AgeingTotals, color: "text-orange-600", bg: "bg-orange-50 border-orange-200" },
    { label: "61–90 Days", key: "days90" as keyof AgeingTotals, color: "text-red-600", bg: "bg-red-50 border-red-200" },
    { label: "90+ Days", key: "over90" as keyof AgeingTotals, color: "text-red-800", bg: "bg-red-100 border-red-400" },
  ];

  const { user, tenant } = useAuth();
  const maxRevenue = monthly.length ? Math.max(...monthly.map((m) => m.revenue), 1) : 1;
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (user?.name || "Owner").split(" ")[0].toUpperCase();

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-5">

        {/* Greeting + Quick Action Buttons matching NestHR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-black">
              {greeting}, {firstName} 👋
            </h2>
            <p className="text-gray-500 text-sm">
              Here&apos;s your {isGst ? "GST & billing" : "counter & khata"} overview for today ({tenant?.gstType || "NON_GST"})
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/pos"
              className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm inline-flex items-center gap-2 hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              <Zap className="w-4 h-4" /> Fast POS
            </Link>
            <Link
              to="/invoices"
              className="border-2 border-black bg-[#FA731C] text-white px-4 py-2 text-sm inline-flex items-center gap-2 hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
            >
              <FileText className="w-4 h-4" /> Invoices
            </Link>
          </div>
        </div>

        {/* KPI cards — 5-col NestHR layout */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="border-2 border-black bg-white p-4 animate-pulse flex items-center gap-3">
                <div className="w-11 h-11 bg-gray-200 border-2 border-black shrink-0" />
                <div className="flex-1">
                  <div className="h-6 bg-gray-200 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {stats.map((s, idx) => (
              <div
                key={s.label}
                style={{ ["--i" as string]: idx }}
                className="border-2 border-black bg-white p-3.5 flex items-center gap-3"
              >
                <div className={`w-11 h-11 ${s.color} border-2 border-black flex items-center justify-center shrink-0`}>
                  <s.icon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl sm:text-2xl text-black leading-tight truncate">{s.value}</p>
                  <p className="text-[11px] uppercase tracking-wider text-gray-500 truncate mt-0.5">{s.label}</p>
                  <p className="text-xs text-gray-500 truncate">{s.sub}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Monthly Revenue Chart + Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Bar chart — spans 2 cols */}
          <div className="lg:col-span-2 border-2 border-black p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base">Monthly Revenue — This FY</h3>
              <a href="/reports" className="text-xs font-bold text-[#024BAB] flex items-center gap-1 hover:underline">
                Full report <ArrowRight className="w-3 h-3" />
              </a>
            </div>
            {chartLoading ? (
              <div className="h-32 flex items-end gap-2">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="flex-1 bg-gray-100 animate-pulse rounded" style={{ height: `${30 + Math.random() * 60}%` }} />
                ))}
              </div>
            ) : monthly.length === 0 ? (
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">No invoice data yet</div>
            ) : (
              <>
                <div className="flex items-end gap-1.5 h-32">
                  {monthly.map((m) => {
                    const pct = Math.max((m.revenue / maxRevenue) * 100, 3);
                    const label = `${MONTHS[m._id.month - 1]} ${m._id.year}`;
                    return (
                      <div key={`${m._id.year}-${m._id.month}`} className="flex-1 flex flex-col items-center gap-1 min-w-0 group relative">
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-10">
                          {label}: {formatCurrency(m.revenue)}
                        </div>
                        <div className="w-full" style={{ height: "108px", display: "flex", alignItems: "flex-end" }}>
                          <div
                            className="w-full bg-[#024BAB] border-2 border-black hover:bg-[#FA731C] transition-colors cursor-default"
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[9px] text-muted-foreground font-semibold">{MONTHS[m._id.month - 1]}</p>
                      </div>
                    );
                  })}
                </div>
                {/* GST sub-bars (thin orange overlay) */}
                <div className="flex gap-1 mt-1 items-center">
                  <span className="w-3 h-2 bg-[#024BAB] border border-black inline-block shrink-0" />
                  <span className="text-[10px] text-muted-foreground mr-4">Revenue</span>
                  <span className="w-3 h-2 bg-[#FA731C] border border-black inline-block shrink-0" />
                  <span className="text-[10px] text-muted-foreground">Hover for details</span>
                </div>
              </>
            )}
          </div>

          {/* Low Stock Alerts */}
          <div className="border-2 border-black overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b-2 border-black bg-red-50">
              <Package className="w-4 h-4 text-red-600 shrink-0" />
              <h3 className="font-display font-bold text-sm text-red-700">Low Stock Alerts</h3>
            </div>
            {lowStock.length === 0 ? (
              <div className="p-6 text-center">
                <CheckCircle className="w-7 h-7 text-green-500 mx-auto mb-2" />
                <p className="text-xs font-semibold text-green-700">All stock levels OK</p>
              </div>
            ) : (
              <div className="divide-y divide-black/10">
                {lowStock.slice(0, 7).map((item) => (
                  <div key={item._id} className="flex items-center justify-between px-4 py-2.5">
                    <div className="min-w-0 mr-2">
                      <p className="text-xs font-bold text-black truncate">{item.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{item.sku}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-xs font-bold px-2 py-0.5 border ${item.stock === 0 ? "border-red-400 bg-red-100 text-red-700" : "border-orange-300 bg-orange-50 text-orange-700"}`}>
                        {item.stock} {item.unit}
                      </span>
                    </div>
                  </div>
                ))}
                {lowStock.length > 7 && (
                  <div className="px-4 py-2 text-center">
                    <a href="/inventory" className="text-xs text-[#024BAB] font-bold hover:underline">
                      +{lowStock.length - 7} more →
                    </a>
                  </div>
                )}
              </div>
            )}
            <div className="border-t-2 border-black px-4 py-2">
              <a href="/inventory" className="text-xs font-bold text-[#024BAB] flex items-center gap-1 hover:underline">
                Manage inventory <ArrowRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Recent Invoices + Recent Purchase Bills */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Recent Invoices */}
          <div className="border-2 border-black overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black bg-[#EFF5FF]">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#024BAB]" />
                <h3 className="font-display font-bold text-sm">Recent Invoices</h3>
              </div>
              <a href="/invoices" className="text-xs font-bold text-[#024BAB] flex items-center gap-1 hover:underline">
                View all <ArrowRight className="w-3 h-3" />
              </a>
            </div>

            {invLoading ? (
              <div className="divide-y divide-black/10">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="px-4 py-3 flex items-center gap-3 animate-pulse">
                    <div className="h-3 bg-gray-100 rounded w-24" />
                    <div className="h-3 bg-gray-100 rounded flex-1" />
                    <div className="h-3 bg-gray-100 rounded w-16" />
                  </div>
                ))}
              </div>
            ) : recentInvoices.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No invoices yet</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-black/10 bg-gray-50">
                        <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Invoice #</th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Customer</th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Date</th>
                        <th className="px-4 py-2 text-right text-xs font-bold text-muted-foreground">Amount</th>
                        <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10">
                      {recentInvoices.map((inv) => (
                        <tr key={inv._id} className="hover:bg-[#EFF5FF]">
                          <td className="px-4 py-2.5">
                            <span className="font-mono text-xs font-bold text-[#024BAB]">{inv.invoiceNumber}</span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="text-xs font-semibold truncate block max-w-[110px]">{inv.customerId?.name || "—"}</span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(inv.invoiceDate)}</span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span className="text-xs font-bold tabular-nums">{formatCurrency(inv.totalAmount)}</span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-sm ${STATUS_PILL[inv.paymentStatus] || STATUS_PILL[inv.status] || "bg-gray-100 text-gray-600"}`}>
                              {inv.paymentStatus || inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Recent Purchase Bills */}
          <div className="border-2 border-black overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b-2 border-black bg-orange-50">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#FA731C]" />
                <h3 className="font-display font-bold text-sm">Recent Purchase Bills</h3>
              </div>
              <a href="/purchase" className="text-xs font-bold text-[#FA731C] flex items-center gap-1 hover:underline">
                View all <ArrowRight className="w-3 h-3" />
              </a>
            </div>

            {billLoading ? (
              <div className="divide-y divide-black/10">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="px-4 py-3 flex items-center gap-3 animate-pulse">
                    <div className="h-3 bg-gray-100 rounded w-24" />
                    <div className="h-3 bg-gray-100 rounded flex-1" />
                    <div className="h-3 bg-gray-100 rounded w-16" />
                  </div>
                ))}
              </div>
            ) : recentBills.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No purchase bills yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/10 bg-gray-50">
                      <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Bill #</th>
                      <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Vendor</th>
                      <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Date</th>
                      <th className="px-4 py-2 text-right text-xs font-bold text-muted-foreground">Amount</th>
                      <th className="px-4 py-2 text-left text-xs font-bold text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {recentBills.map((bill) => (
                      <tr key={bill._id} className="hover:bg-orange-50">
                        <td className="px-4 py-2.5">
                          <span className="font-mono text-xs font-bold text-[#FA731C]">{bill.billNumber || "—"}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="text-xs font-semibold truncate block max-w-[110px]">{bill.vendorId?.name || "—"}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">{fmtDate(bill.billDate)}</span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="text-xs font-bold tabular-nums">{formatCurrency(bill.totalAmount)}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-sm ${STATUS_PILL[bill.paymentStatus] || "bg-gray-100 text-gray-600"}`}>
                            {bill.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Outstanding Ageing */}
        <div className="border-2 border-black p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-base">Outstanding — Ageing</h3>
              <p className="text-xs text-muted-foreground mt-0.5">How long customers owe you money</p>
            </div>
            {outstanding && outstanding.totalInvoices > 0 && (
              <div className="text-right">
                <p className="text-xs text-muted-foreground uppercase font-bold">Total Outstanding</p>
                <p className="font-display font-bold text-xl text-red-600">{formatCurrency(outstanding.grandTotal)}</p>
                <p className="text-xs text-muted-foreground">{outstanding.totalInvoices} invoice{outstanding.totalInvoices !== 1 ? "s" : ""}</p>
              </div>
            )}
          </div>

          {outLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="border-2 border-black/10 p-4 animate-pulse">
                  <div className="h-3 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-6 bg-gray-100 rounded w-full" />
                </div>
              ))}
            </div>
          ) : !outstanding || outstanding.grandTotal === 0 ? (
            <div className="border-2 border-green-300 bg-green-50 px-4 py-5 text-center">
              <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="font-bold text-green-700 text-sm">All caught up!</p>
              <p className="text-xs text-green-600 mt-1">No outstanding payments</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {ageingBuckets.map((b) => {
                const amount = outstanding.totals[b.key] || 0;
                const pct = outstanding.grandTotal > 0 ? (amount / outstanding.grandTotal) * 100 : 0;
                return (
                  <div key={b.key} className={`border-2 ${b.bg} p-4`}>
                    <p className="text-xs font-bold text-muted-foreground mb-1">{b.label}</p>
                    <p className={`font-display font-bold text-lg ${b.color}`}>{formatCurrency(amount)}</p>
                    <div className="mt-2 h-1.5 bg-black/10 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${amount > 0 ? "bg-current opacity-40" : ""}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{pct.toFixed(0)}% of total</p>
                  </div>
                );
              })}
            </div>
          )}
          {outstanding && outstanding.grandTotal > 0 && (
            <p className="text-xs text-muted-foreground mt-3">
              Go to <a href="/invoices" className="text-[#024BAB] font-semibold underline">Invoices</a> to record payments or follow up.
            </p>
          )}
        </div>

      </div>
    </AppLayout>
  );
}
