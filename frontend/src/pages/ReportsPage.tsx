import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { reportsAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Users,
  Package,
  Download,
  FileText,
  MapPin,
  Building2,
  Tag,
  DollarSign,
  CreditCard,
  Loader2,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Summary {
  sales: { revenue: number; gst: number; count: number };
  purchase: { total: number; itc: number; count: number };
  monthly: { _id: { year: number; month: number }; revenue: number; gst: number }[];
}
interface TopCustomer {
  _id: string; total: number; count: number; customer?: { name: string; gstin?: string };
}
interface TopProduct {
  _id: string; totalQty: number; totalRevenue: number;
  product?: { name: string; sku: string; unit: string };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const now = new Date();
const fyStart = now.getMonth() >= 3
  ? new Date(now.getFullYear(), 3, 1)
  : new Date(now.getFullYear() - 1, 3, 1);

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "sales", label: "Sales", icon: TrendingUp },
  { id: "purchase", label: "Purchase", icon: ShoppingCart },
  { id: "gst", label: "GST", icon: FileText },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "finance", label: "Finance", icon: DollarSign },
] as const;

type TabId = typeof TABS[number]["id"];

// ── Helpers ───────────────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fmt(n: number | undefined | null) {
  return formatCurrency(n ?? 0);
}
function fmtN(n: number | undefined | null) {
  return (n ?? 0).toFixed(2);
}
function fmtDate(d: string) {
  return d ? new Date(d).toLocaleDateString("en-IN") : "—";
}

// ── Sub-components ────────────────────────────────────────────────────────────

function LoadingRows({ cols }: { cols: number }) {
  return (
    <>
      {[...Array(5)].map((_, i) => (
        <tr key={i} className="animate-pulse">
          {[...Array(cols)].map((__, j) => (
            <td key={j} className="px-3 py-3 border-b border-black/10">
              <div className="h-3 bg-gray-100 rounded w-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function ReportTable({
  headers,
  children,
  loading,
  colCount,
  emptyMsg = "No data for this period",
  isEmpty,
}: {
  headers: string[];
  children: React.ReactNode;
  loading: boolean;
  colCount: number;
  emptyMsg?: string;
  isEmpty: boolean;
}) {
  return (
    <div className="overflow-x-auto border-2 border-black">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-[#024BAB] text-white">
            {headers.map((h) => (
              <th key={h} className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <LoadingRows cols={colCount} />
          ) : isEmpty ? (
            <tr>
              <td colSpan={colCount} className="px-4 py-10 text-center text-sm text-muted-foreground">
                {emptyMsg}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  onExport,
  exporting,
  color = "text-[#024BAB]",
}: {
  icon: React.ElementType;
  title: string;
  onExport: () => void;
  exporting: boolean;
  color?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <Icon className={`w-5 h-5 ${color}`} />
        <h3 className="font-display font-bold text-base">{title}</h3>
      </div>
      <button
        onClick={onExport}
        disabled={exporting}
        className="border-2 border-black bg-white px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 hover:bg-[#EFF5FF] disabled:opacity-60"
      >
        {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
        Export Excel
      </button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const [from, setFrom] = useState(fyStart.toISOString().slice(0, 10));
  const [to, setTo] = useState(now.toISOString().slice(0, 10));
  const params = { from, to };

  // Overview
  const [summary, setSummary] = useState<Summary | null>(null);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Sales
  const [salesReg, setSalesReg] = useState<any[]>([]);
  const [loadingSalesReg, setLoadingSalesReg] = useState(false);
  const [custSales, setCustSales] = useState<any[]>([]);
  const [loadingCustSales, setLoadingCustSales] = useState(false);
  const [stateWise, setStateWise] = useState<any[]>([]);
  const [loadingStateWise, setLoadingStateWise] = useState(false);

  // Purchase
  const [purchReg, setPurchReg] = useState<any[]>([]);
  const [loadingPurchReg, setLoadingPurchReg] = useState(false);
  const [vendPurch, setVendPurch] = useState<any[]>([]);
  const [loadingVendPurch, setLoadingVendPurch] = useState(false);

  // GST
  const [hsnData, setHsnData] = useState<any[]>([]);
  const [loadingHsn, setLoadingHsn] = useState(false);
  const [rateData, setRateData] = useState<any[]>([]);
  const [loadingRate, setLoadingRate] = useState(false);

  // Inventory
  const [stockData, setStockData] = useState<any[]>([]);
  const [loadingStock, setLoadingStock] = useState(false);

  // Finance
  const [pnlData, setPnlData] = useState<any>(null);
  const [loadingPnl, setLoadingPnl] = useState(false);
  const [collData, setCollData] = useState<any[]>([]);
  const [loadingColl, setLoadingColl] = useState(false);

  // Export loading states
  const [exporting, setExporting] = useState<Record<string, boolean>>({});

  const setExp = (key: string, v: boolean) =>
    setExporting((e) => ({ ...e, [key]: v }));

  const doExport = async (endpoint: string, filename: string) => {
    setExp(endpoint, true);
    try {
      const r = await reportsAPI.exportReport(endpoint, params);
      triggerDownload(r.data, filename);
    } catch {
      // silent — user will notice nothing downloaded
    } finally {
      setExp(endpoint, false);
    }
  };

  // Fetch overview (always on mount + date apply)
  const fetchOverview = useCallback(() => {
    setLoadingOverview(true);
    Promise.all([
      reportsAPI.summary(params),
      reportsAPI.topCustomers(params),
      reportsAPI.topProducts(params),
    ])
      .then(([s, c, p]: any[]) => {
        setSummary(s.data);
        setTopCustomers(c.data);
        setTopProducts(p.data);
      })
      .catch(console.error)
      .finally(() => setLoadingOverview(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch tab-specific data
  const fetchSales = useCallback(() => {
    setLoadingSalesReg(true);
    reportsAPI.salesRegister(params).then((r: any) => setSalesReg(r.data)).catch(console.error).finally(() => setLoadingSalesReg(false));
    setLoadingCustSales(true);
    reportsAPI.customerSales(params).then((r: any) => setCustSales(r.data)).catch(console.error).finally(() => setLoadingCustSales(false));
    setLoadingStateWise(true);
    reportsAPI.stateWise(params).then((r: any) => setStateWise(r.data)).catch(console.error).finally(() => setLoadingStateWise(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPurchase = useCallback(() => {
    setLoadingPurchReg(true);
    reportsAPI.purchaseRegister(params).then((r: any) => setPurchReg(r.data)).catch(console.error).finally(() => setLoadingPurchReg(false));
    setLoadingVendPurch(true);
    reportsAPI.vendorPurchase(params).then((r: any) => setVendPurch(r.data)).catch(console.error).finally(() => setLoadingVendPurch(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchGst = useCallback(() => {
    setLoadingHsn(true);
    reportsAPI.hsnSummary(params).then((r: any) => setHsnData(r.data)).catch(console.error).finally(() => setLoadingHsn(false));
    setLoadingRate(true);
    reportsAPI.gstRateWise(params).then((r: any) => setRateData(r.data)).catch(console.error).finally(() => setLoadingRate(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchInventory = useCallback(() => {
    setLoadingStock(true);
    reportsAPI.stockSummary(params).then((r: any) => setStockData(r.data)).catch(console.error).finally(() => setLoadingStock(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchFinance = useCallback(() => {
    setLoadingPnl(true);
    reportsAPI.pnl(params).then((r: any) => setPnlData(r.data)).catch(console.error).finally(() => setLoadingPnl(false));
    setLoadingColl(true);
    reportsAPI.paymentCollection(params).then((r: any) => setCollData(r.data)).catch(console.error).finally(() => setLoadingColl(false));
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchForTab = useCallback((t: TabId) => {
    if (t === "overview") fetchOverview();
    else if (t === "sales") fetchSales();
    else if (t === "purchase") fetchPurchase();
    else if (t === "gst") fetchGst();
    else if (t === "inventory") fetchInventory();
    else if (t === "finance") fetchFinance();
  }, [fetchOverview, fetchSales, fetchPurchase, fetchGst, fetchInventory, fetchFinance]);

  useEffect(() => { fetchOverview(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTabChange = (t: TabId) => {
    setTab(t);
    fetchForTab(t);
  };

  const handleApply = () => fetchForTab(tab);

  const maxMonthly = summary ? Math.max(...summary.monthly.map((m) => m.revenue), 1) : 1;
  const netGST = summary ? summary.sales.gst - summary.purchase.itc : 0;

  return (
    <AppLayout title="Reports">
      <div className="space-y-4">
        {/* Date filter bar */}
        <div className="border-2 border-black p-4 flex flex-wrap gap-3 items-end bg-white">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
              className="border-2 border-black px-3 py-1.5 text-sm outline-none focus:border-[#024BAB]" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
              className="border-2 border-black px-3 py-1.5 text-sm outline-none focus:border-[#024BAB]" />
          </div>
          <button onClick={handleApply}
            className="border-2 border-black bg-[#024BAB] text-white px-5 py-2 text-sm font-bold hover:opacity-90">
            Apply
          </button>
          <div className="flex gap-2 ml-auto">
            {[
              { label: "This FY", from: fyStart, to: now },
              { label: "This Month", from: new Date(now.getFullYear(), now.getMonth(), 1), to: now },
              { label: "Last Month", from: new Date(now.getFullYear(), now.getMonth() - 1, 1), to: new Date(now.getFullYear(), now.getMonth(), 0) },
            ].map((q) => (
              <button key={q.label}
                onClick={() => { setFrom(q.from.toISOString().slice(0, 10)); setTo(q.to.toISOString().slice(0, 10)); }}
                className="border-2 border-black px-3 py-1.5 text-xs font-bold bg-white hover:bg-[#EFF5FF]">
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex overflow-x-auto border-b-2 border-black bg-white">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => handleTabChange(t.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-bold whitespace-nowrap border-r-2 border-black transition-colors ${active ? "bg-[#024BAB] text-white" : "bg-white text-black hover:bg-[#EFF5FF]"}`}>
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ── Overview Tab ── */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Summary cards */}
            {loadingOverview ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="border-2 border-black p-5 animate-pulse">
                    <div className="h-3 bg-gray-200 rounded w-1/2 mb-3" />
                    <div className="h-7 bg-gray-200 rounded w-3/4" />
                  </div>
                ))}
              </div>
            ) : summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Sales Revenue", value: fmt(summary.sales.revenue), sub: `${summary.sales.count} invoices`, icon: TrendingUp, color: "bg-[#024BAB]" },
                  { label: "GST Collected", value: fmt(summary.sales.gst), sub: "Output tax", icon: BarChart3, color: "bg-[#FA731C]" },
                  { label: "Purchase Total", value: fmt(summary.purchase.total), sub: `${summary.purchase.count} bills`, icon: ShoppingCart, color: "bg-purple-500" },
                  { label: netGST >= 0 ? "Net GST Payable" : "ITC Excess", value: fmt(Math.abs(netGST)), sub: `ITC: ${fmt(summary.purchase.itc)}`, icon: CreditCard, color: netGST >= 0 ? "bg-red-500" : "bg-green-500" },
                ].map((s) => (
                  <div key={s.label} className="border-2 border-black p-5">
                    <div className="flex items-start justify-between mb-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
                      <div className={`w-8 h-8 ${s.color} border-2 border-black flex items-center justify-center`}>
                        <s.icon className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="font-display font-bold text-2xl text-black mb-1">{s.value}</p>
                    <p className="text-xs text-muted-foreground font-medium">{s.sub}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Monthly bar chart */}
            {!loadingOverview && summary && summary.monthly.length > 0 && (
              <div className="border-2 border-black p-5">
                <h3 className="font-display font-bold text-base mb-4">Monthly Revenue (₹)</h3>
                <div className="flex items-end gap-1.5 h-36">
                  {summary.monthly.map((m) => {
                    const pct = Math.max((m.revenue / maxMonthly) * 100, 4);
                    return (
                      <div key={`${m._id.year}-${m._id.month}`} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                        <div className="w-full relative" style={{ height: "100px" }}>
                          <div title={fmt(m.revenue)}
                            className="absolute bottom-0 w-full bg-[#024BAB] border-2 border-black transition-all cursor-default"
                            style={{ height: `${pct}%` }} />
                        </div>
                        <p className="text-[9px] text-muted-foreground font-semibold">{MONTHS[m._id.month - 1]}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top customers + products */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="border-2 border-black overflow-hidden">
                <div className="flex items-center gap-2 p-4 border-b-2 border-black bg-[#EFF5FF]">
                  <Users className="w-4 h-4 text-[#024BAB]" />
                  <h3 className="font-display font-bold text-sm">Top Customers</h3>
                </div>
                {loadingOverview ? <div className="p-4 space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />)}</div>
                  : topCustomers.length === 0 ? <div className="p-8 text-center text-sm text-muted-foreground">No data</div>
                  : <div className="divide-y divide-black/10">
                    {topCustomers.slice(0, 8).map((c, i) => (
                      <div key={c._id || i} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">#{i + 1}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-black truncate">{c.customer?.name || "Unknown"}</p>
                            <p className="text-xs text-muted-foreground">{c.count} invoices</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-[#024BAB] shrink-0 ml-2">{fmt(c.total)}</p>
                      </div>
                    ))}
                  </div>}
              </div>

              <div className="border-2 border-black overflow-hidden">
                <div className="flex items-center gap-2 p-4 border-b-2 border-black bg-[#EFF5FF]">
                  <Package className="w-4 h-4 text-[#FA731C]" />
                  <h3 className="font-display font-bold text-sm">Top Products</h3>
                </div>
                {loadingOverview ? <div className="p-4 space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />)}</div>
                  : topProducts.length === 0 ? <div className="p-8 text-center text-sm text-muted-foreground">No data</div>
                  : <div className="divide-y divide-black/10">
                    {topProducts.slice(0, 8).map((p, i) => (
                      <div key={p._id || i} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">#{i + 1}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-black truncate">{p.product?.name || "Unknown"}</p>
                            <p className="text-xs text-muted-foreground">{p.totalQty} {p.product?.unit || "units"} sold</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-[#FA731C] shrink-0 ml-2">{fmt(p.totalRevenue)}</p>
                      </div>
                    ))}
                  </div>}
              </div>
            </div>
          </div>
        )}

        {/* ── Sales Tab ── */}
        {tab === "sales" && (
          <div className="space-y-8">
            {/* Sales Register */}
            <div>
              <SectionHeader icon={FileText} title="Sales Register" exporting={exporting["sales-register"]}
                onExport={() => doExport("sales-register", `sales-register-${from}-to-${to}.xlsx`)} />
              <ReportTable loading={loadingSalesReg} isEmpty={!loadingSalesReg && salesReg.length === 0} colCount={14}
                headers={["Invoice #", "Date", "Customer", "GSTIN", "State", "Type", "Taxable", "CGST", "SGST", "IGST", "Total", "Status", "Payment", "Balance"]}>
                {salesReg.map((row, i) => (
                  <tr key={i} className="hover:bg-[#EFF5FF]">
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs font-bold text-[#024BAB]">{row.invoiceNumber}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs whitespace-nowrap">{fmtDate(row.invoiceDate)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs font-semibold max-w-[140px] truncate">{row.customerId?.name || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs">{row.customerId?.gstin || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.placeOfSupply || row.customerId?.state || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.invoiceType?.replace(/_/g, " ")}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.subTotal)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.cgstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sgstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.igstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold">{fmtN(row.totalAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.status}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.paymentStatus}</td>
                    <td className={`px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold ${(row.totalAmount - (row.paidAmount || 0)) > 0 ? "text-red-600" : "text-green-600"}`}>
                      {fmtN(row.totalAmount - (row.paidAmount || 0))}
                    </td>
                  </tr>
                ))}
              </ReportTable>
            </div>

            {/* Customer-wise Sales */}
            <div>
              <SectionHeader icon={Users} title="Customer-wise Sales" exporting={exporting["customer-sales"]}
                onExport={() => doExport("customer-sales", `customer-sales-${from}-to-${to}.xlsx`)} />
              <ReportTable loading={loadingCustSales} isEmpty={!loadingCustSales && custSales.length === 0} colCount={6}
                headers={["Customer", "GSTIN", "State", "Invoices", "Taxable (₹)", "Total (₹)"]}>
                {custSales.map((row, i) => (
                  <tr key={i} className="hover:bg-[#EFF5FF]">
                    <td className="px-3 py-2.5 border-b border-black/10 font-bold text-sm">{row.customerName || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs">{row.gstin || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.state || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.count}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.taxable)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold text-[#024BAB]">{fmtN(row.total)}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>

            {/* State-wise Sales */}
            <div>
              <SectionHeader icon={MapPin} title="State-wise Sales" exporting={exporting["state-wise"]}
                onExport={() => doExport("state-wise", `state-wise-${from}-to-${to}.xlsx`)} />
              <ReportTable loading={loadingStateWise} isEmpty={!loadingStateWise && stateWise.length === 0} colCount={6}
                headers={["State", "Invoices", "Taxable (₹)", "CGST (₹)", "SGST (₹)", "IGST (₹)", "Total (₹)"]}>
                {stateWise.map((row, i) => (
                  <tr key={i} className="hover:bg-[#EFF5FF]">
                    <td className="px-3 py-2.5 border-b border-black/10 font-bold text-sm">{row.state || "Unknown"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.count}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.taxable)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.cgst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sgst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.igst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold text-[#024BAB]">{fmtN(row.total)}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>
          </div>
        )}

        {/* ── Purchase Tab ── */}
        {tab === "purchase" && (
          <div className="space-y-8">
            {/* Purchase Register */}
            <div>
              <SectionHeader icon={ShoppingCart} title="Purchase Register" exporting={exporting["purchase-register"]}
                onExport={() => doExport("purchase-register", `purchase-register-${from}-to-${to}.xlsx`)} color="text-[#FA731C]" />
              <ReportTable loading={loadingPurchReg} isEmpty={!loadingPurchReg && purchReg.length === 0} colCount={11}
                headers={["Bill #", "Date", "Vendor", "GSTIN", "State", "Taxable", "CGST", "SGST", "IGST", "Total", "Status"]}>
                {purchReg.map((row, i) => (
                  <tr key={i} className="hover:bg-orange-50">
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs font-bold text-[#FA731C]">{row.billNumber || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs whitespace-nowrap">{fmtDate(row.billDate)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs font-semibold max-w-[140px] truncate">{row.vendorId?.name || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs">{row.vendorId?.gstin || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.placeOfSupply || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.subTotal)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.cgstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sgstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.igstAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold">{fmtN(row.totalAmount)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.paymentStatus}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>

            {/* Vendor-wise */}
            <div>
              <SectionHeader icon={Building2} title="Vendor-wise Purchase" exporting={exporting["vendor-purchase"]}
                onExport={() => doExport("vendor-purchase", `vendor-purchase-${from}-to-${to}.xlsx`)} color="text-[#FA731C]" />
              <ReportTable loading={loadingVendPurch} isEmpty={!loadingVendPurch && vendPurch.length === 0} colCount={5}
                headers={["Vendor", "GSTIN", "Bills", "ITC Eligible (₹)", "Total (₹)"]}>
                {vendPurch.map((row, i) => (
                  <tr key={i} className="hover:bg-orange-50">
                    <td className="px-3 py-2.5 border-b border-black/10 font-bold text-sm">{row.vendorName || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs">{row.gstin || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.count}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.gst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold text-[#FA731C]">{fmtN(row.total)}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>
          </div>
        )}

        {/* ── GST Tab ── */}
        {tab === "gst" && (
          <div className="space-y-8">
            {/* HSN Summary */}
            <div>
              <SectionHeader icon={Tag} title="HSN/SAC Summary" exporting={exporting["hsn-summary"]}
                onExport={() => doExport("hsn-summary", `hsn-summary-${from}-to-${to}.xlsx`)} />
              <ReportTable loading={loadingHsn} isEmpty={!loadingHsn && hsnData.length === 0} colCount={8}
                headers={["HSN/SAC", "Description", "UQC", "Qty", "Taxable (₹)", "IGST (₹)", "CGST (₹)", "SGST (₹)"]}>
                {hsnData.map((row, i) => (
                  <tr key={i} className="hover:bg-[#EFF5FF]">
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs font-bold">{row.hsn || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs max-w-[160px] truncate">{row.description || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.uqc || "NOS"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{(row.totalQty ?? 0).toFixed(2)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold">{fmtN(row.taxable)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.igst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.cgst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sgst)}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>

            {/* GST Rate-wise */}
            <div>
              <SectionHeader icon={BarChart3} title="GST Rate-wise Summary" exporting={exporting["gst-rate-wise"]}
                onExport={() => doExport("gst-rate-wise", `gst-rate-wise-${from}-to-${to}.xlsx`)} />
              <ReportTable loading={loadingRate} isEmpty={!loadingRate && rateData.length === 0} colCount={7}
                headers={["GST Rate (%)", "Invoices", "Taxable (₹)", "IGST (₹)", "CGST (₹)", "SGST (₹)", "Total GST (₹)"]}>
                {rateData.map((row, i) => (
                  <tr key={i} className="hover:bg-[#EFF5FF]">
                    <td className="px-3 py-2.5 border-b border-black/10 font-bold">{row.rate}%</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.count}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.taxable)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.igst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.cgst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sgst)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold text-[#024BAB]">{fmtN((row.igst ?? 0) + (row.cgst ?? 0) + (row.sgst ?? 0))}</td>
                  </tr>
                ))}
              </ReportTable>
            </div>

            {/* Quick GSTR info panel */}
            <div className="border-2 border-black p-5 bg-[#EFF5FF]">
              <h3 className="font-display font-bold text-sm mb-3 text-[#024BAB]">Filing Reminders</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                {[
                  { name: "GSTR-1", desc: "Outward supplies", due: "11th of next month" },
                  { name: "GSTR-3B", desc: "Summary return + payment", due: "20th of next month" },
                  { name: "GSTR-9", desc: "Annual return", due: "31st December" },
                ].map((g) => (
                  <div key={g.name} className="border-2 border-black bg-white p-3">
                    <p className="font-bold text-[#024BAB]">{g.name}</p>
                    <p className="text-xs text-muted-foreground">{g.desc}</p>
                    <p className="text-xs font-semibold mt-1">Due: {g.due}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Inventory Tab ── */}
        {tab === "inventory" && (
          <div className="space-y-8">
            <div>
              <SectionHeader icon={Package} title="Stock Summary" exporting={exporting["stock-summary"]}
                onExport={() => doExport("stock-summary", "stock-summary.xlsx")} color="text-purple-600" />
              <ReportTable loading={loadingStock} isEmpty={!loadingStock && stockData.length === 0} colCount={8}
                headers={["SKU", "Product Name", "Category", "Unit", "In Stock", "Reorder Lvl", "Rate (₹)", "Value (₹)"]}>
                {stockData.map((row, i) => (
                  <tr key={i} className={`hover:bg-purple-50 ${row.stock <= (row.reorderLevel ?? 0) ? "bg-red-50" : ""}`}>
                    <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs font-bold">{row.sku}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-sm font-semibold max-w-[160px] truncate">{row.name}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.category?.name || "—"}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.unit}</td>
                    <td className={`px-3 py-2.5 border-b border-black/10 text-xs text-center font-bold ${row.stock <= (row.reorderLevel ?? 0) ? "text-red-600" : "text-green-700"}`}>
                      {row.stock}
                    </td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-center">{row.reorderLevel ?? 0}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.sellingPrice)}</td>
                    <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold text-purple-600">{fmtN(row.stock * (row.purchasePrice ?? row.sellingPrice ?? 0))}</td>
                  </tr>
                ))}
              </ReportTable>
              {!loadingStock && stockData.length > 0 && (
                <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-100 border border-red-300 inline-block" /> Low / out of stock</span>
                  <span>Total products: {stockData.length}</span>
                  <span>Total value: {fmt(stockData.reduce((acc, r) => acc + r.stock * (r.purchasePrice ?? r.sellingPrice ?? 0), 0))}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Finance Tab ── */}
        {tab === "finance" && (
          <div className="space-y-8">
            {/* P&L */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="w-5 h-5 text-green-600" />
                <h3 className="font-display font-bold text-base">Profit & Loss Statement</h3>
              </div>
              {loadingPnl ? (
                <div className="border-2 border-black p-5 animate-pulse space-y-3">
                  {[...Array(6)].map((_, i) => <div key={i} className="h-5 bg-gray-100 rounded" />)}
                </div>
              ) : pnlData ? (
                <div className="border-2 border-black overflow-hidden">
                  {[
                    { label: "Gross Revenue (Sales)", value: pnlData.salesRevenue, bold: false, color: "text-[#024BAB]" },
                    { label: "(-) GST Collected (Output)", value: -pnlData.salesGST, bold: false, color: "text-red-600" },
                    { label: "Net Revenue (ex-GST)", value: pnlData.salesTaxable, bold: true, color: "text-black", borderTop: true },
                    { label: "(-) Cost of Purchase (ex-GST)", value: -pnlData.purchaseTaxable, bold: false, color: "text-red-600" },
                    { label: "(+) ITC (Input Tax Credit)", value: pnlData.itcAvailable, bold: false, color: "text-green-600" },
                    { label: "Gross Profit", value: pnlData.grossProfit, bold: true, color: pnlData.grossProfit >= 0 ? "text-green-700" : "text-red-600", borderTop: true },
                    { label: `Gross Margin`, value: null, note: `${pnlData.grossMarginPct}%`, bold: false, color: "text-muted-foreground" },
                    { label: "Net GST Payable", value: pnlData.netGSTPayable, bold: false, color: pnlData.netGSTPayable > 0 ? "text-red-600" : "text-green-600" },
                  ].map((row, i) => (
                    <div key={i} className={`flex items-center justify-between px-5 py-3 ${(row as any).borderTop ? "border-t-2 border-black bg-[#EFF5FF]" : "border-b border-black/10"}`}>
                      <span className={`text-sm ${row.bold ? "font-bold" : "font-medium"}`}>{row.label}</span>
                      {(row as any).note != null ? (
                        <span className={`text-sm font-bold tabular-nums ${row.color}`}>{(row as any).note}</span>
                      ) : row.value != null ? (
                        <span className={`text-sm font-bold tabular-nums ${row.color || (row.value >= 0 ? "text-green-700" : "text-red-600")}`}>
                          {row.value >= 0 ? "+" : "-"}{fmt(Math.abs(row.value))}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-2 border-black p-8 text-center text-sm text-muted-foreground">No data for this period</div>
              )}
            </div>

            {/* Payment Collection */}
            <div>
              <SectionHeader icon={CreditCard} title="Payment Collection Report" exporting={exporting["payment-collection"]}
                onExport={() => doExport("payment-collection", `payment-collection-${from}-to-${to}.xlsx`)} color="text-green-600" />
              <ReportTable loading={loadingColl} isEmpty={!loadingColl && collData.length === 0} colCount={7}
                headers={["Invoice #", "Date", "Customer", "Total (₹)", "Paid (₹)", "Balance (₹)", "Status"]}>
                {collData.map((row, i) => {
                  const balance = (row.totalAmount ?? 0) - (row.paidAmount ?? 0);
                  return (
                    <tr key={i} className="hover:bg-green-50">
                      <td className="px-3 py-2.5 border-b border-black/10 font-mono text-xs font-bold text-[#024BAB]">{row.invoiceNumber}</td>
                      <td className="px-3 py-2.5 border-b border-black/10 text-xs whitespace-nowrap">{fmtDate(row.invoiceDate)}</td>
                      <td className="px-3 py-2.5 border-b border-black/10 text-xs font-semibold max-w-[140px] truncate">{row.customerId?.name || "—"}</td>
                      <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right">{fmtN(row.totalAmount)}</td>
                      <td className="px-3 py-2.5 border-b border-black/10 text-xs text-right text-green-700 font-bold">{fmtN(row.paidAmount)}</td>
                      <td className={`px-3 py-2.5 border-b border-black/10 text-xs text-right font-bold ${balance > 0 ? "text-red-600" : "text-green-600"}`}>
                        {fmtN(balance)}
                      </td>
                      <td className="px-3 py-2.5 border-b border-black/10 text-xs">{row.paymentStatus}</td>
                    </tr>
                  );
                })}
              </ReportTable>
              {!loadingColl && collData.length > 0 && (
                <div className="flex gap-6 mt-3 text-xs font-semibold">
                  <span>Total Billed: <span className="text-[#024BAB]">{fmt(collData.reduce((a, r) => a + (r.totalAmount ?? 0), 0))}</span></span>
                  <span>Total Collected: <span className="text-green-600">{fmt(collData.reduce((a, r) => a + (r.paidAmount ?? 0), 0))}</span></span>
                  <span>Total Outstanding: <span className="text-red-600">{fmt(collData.reduce((a, r) => a + (r.totalAmount ?? 0) - (r.paidAmount ?? 0), 0))}</span></span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
