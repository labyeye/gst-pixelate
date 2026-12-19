"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Zap,
  IndianRupee,
  Users,
  Building2,
  Package,
  ChevronRight,
} from "lucide-react";
import { gstAPI } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// ── Mock data for charts ─────────────────────────────────────────────────────
const monthlyRevenue = [
  { month: "Apr", revenue: 840000, gst: 151200 },
  { month: "May", revenue: 920000, gst: 165600 },
  { month: "Jun", revenue: 780000, gst: 140400 },
  { month: "Jul", revenue: 1050000, gst: 189000 },
  { month: "Aug", revenue: 980000, gst: 176400 },
  { month: "Sep", revenue: 1120000, gst: 201600 },
  { month: "Oct", revenue: 1230000, gst: 221400 },
  { month: "Nov", revenue: 1180000, gst: 212400 },
  { month: "Dec", revenue: 1350000, gst: 243000 },
  { month: "Jan", revenue: 1290000, gst: 232200 },
  { month: "Feb", revenue: 1420000, gst: 255600 },
  { month: "Mar", revenue: 1560000, gst: 280800 },
];

const gstBreakdown = [
  { name: "CGST", value: 45 },
  { name: "SGST", value: 45 },
  { name: "IGST", value: 10 },
];

const COLORS = ["#047857", "#F97316", "#6366F1"];

const recentInvoices = [
  {
    id: "INV-25-00123",
    customer: "Tata Consultancy Services",
    amount: 254800,
    status: "PAID",
    date: "2026-06-01",
  },
  {
    id: "INV-25-00122",
    customer: "Infosys Ltd",
    amount: 182500,
    status: "PENDING",
    date: "2026-05-30",
  },
  {
    id: "INV-25-00121",
    customer: "Wipro Technologies",
    amount: 95000,
    status: "OVERDUE",
    date: "2026-05-25",
  },
  {
    id: "INV-25-00120",
    customer: "HCL Technologies",
    amount: 320000,
    status: "PAID",
    date: "2026-05-22",
  },
  {
    id: "INV-25-00119",
    customer: "Tech Mahindra",
    amount: 147000,
    status: "DRAFT",
    date: "2026-05-20",
  },
];

const gstrAlerts = [
  {
    type: "GSTR-1",
    period: "May 2026",
    dueDate: "2026-06-11",
    status: "pending",
  },
  {
    type: "GSTR-3B",
    period: "May 2026",
    dueDate: "2026-06-20",
    status: "pending",
  },
  {
    type: "GSTR-1",
    period: "Apr 2026",
    dueDate: "2026-05-11",
    status: "filed",
  },
];

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  bg,
  trend,
  to,
}: {
  title: string;
  value: string;
  sub?: string;
  icon: any;
  bg: string;
  trend?: "up" | "down";
  to?: string;
}) {
  const card = (
    <div className="nb-card p-4 flex flex-col gap-3 nb-card-hover bg-white cursor-pointer">
      <div className="flex items-start justify-between">
        <div
          className={cn(
            "w-10 h-10 border-2 border-black flex items-center justify-center shrink-0",
            bg,
          )}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>
        {trend && (
          <span
            className={cn(
              "flex items-center gap-0.5 text-xs font-black px-2 py-0.5 border-2 border-black nb-shadow-sm",
              trend === "up"
                ? "bg-[#A3E635] text-black"
                : "bg-[#EF4444] text-white",
            )}
          >
            {trend === "up" ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
          </span>
        )}
      </div>
      <div>
        <p className="font-display font-black text-2xl text-black">{value}</p>
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mt-0.5">
          {title}
        </p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  );
  if (to) return <Link href={to}>{card}</Link>;
  return card;
}

const statusColors: Record<string, string> = {
  PAID: "nb-tag-green",
  PENDING: "nb-tag-yellow",
  OVERDUE: "nb-tag-red",
  DRAFT: "nb-tag-white",
  PARTIALLY_PAID: "nb-tag-orange",
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: stats } = useQuery({
    queryKey: ["gst-dashboard"],
    queryFn: gstAPI.getDashboard,
    placeholderData: {
      totalRevenue: 14520000,
      monthRevenue: 1560000,
      monthGST: 280800,
      yearGST: 2469600,
      pendingReceivables: 758000,
      invoiceCount: 423,
      draftCount: 12,
    },
  });

  const kpis = [
    {
      title: "Total Revenue (FY)",
      value: formatCurrency(stats?.totalRevenue || 0),
      sub: "Financial Year 2025-26",
      icon: IndianRupee,
      bg: "bg-[#047857]",
      trend: "up" as const,
      to: "/reports",
    },
    {
      title: "This Month Revenue",
      value: formatCurrency(stats?.monthRevenue || 0),
      sub: "March 2026",
      icon: TrendingUp,
      bg: "bg-[#6366F1]",
      trend: "up" as const,
      to: "/reports",
    },
    {
      title: "GST Collected (FY)",
      value: formatCurrency(stats?.yearGST || 0),
      sub: "CGST + SGST + IGST",
      icon: Receipt,
      bg: "bg-[#F97316]",
      to: "/gst/dashboard",
    },
    {
      title: "Pending Receivables",
      value: formatCurrency(stats?.pendingReceivables || 0),
      sub: `${stats?.draftCount || 0} draft invoices`,
      icon: Clock,
      bg: "bg-[#EF4444]",
      trend: "down" as const,
      to: "/gst/invoices",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-black text-2xl text-black">
            Good morning, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Here&apos;s your business summary for FY 2025-26
          </p>
        </div>
        <Link
          href="/gst/invoices/new"
          className="nb-btn bg-[#047857] text-white px-4 py-2.5 text-sm font-black uppercase flex items-center gap-2"
        >
          <Receipt className="w-4 h-4" /> New Invoice
        </Link>
      </div>

      {/* GST Filing alerts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {gstrAlerts.map((alert) => (
          <div
            key={`${alert.type}-${alert.period}`}
            className={cn(
              "border-2 border-black p-3 flex items-center gap-3 nb-shadow-sm",
              alert.status === "filed" ? "bg-[#F0FDF4]" : "bg-[#FFF7ED]",
            )}
          >
            {alert.status === "filed" ? (
              <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#F97316] shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-black">
                {alert.type} — {alert.period}
              </p>
              <p className="text-xs text-muted-foreground">
                {alert.status === "filed"
                  ? "Filed ✓"
                  : `Due: ${formatDate(alert.dueDate)}`}
              </p>
            </div>
            {alert.status !== "filed" && (
              <Link
                href={`/gst/${alert.type.toLowerCase().replace("-", "")}`}
                className="text-xs font-black text-[#F97316] hover:underline shrink-0"
              >
                File now
              </Link>
            )}
          </div>
        ))}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.title} {...kpi} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Revenue & GST chart */}
        <div className="xl:col-span-2 nb-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-black text-base">
              Revenue & GST Trend (FY 2025-26)
            </h2>
            <span className="text-xs font-black px-2 py-1 border-2 border-black nb-shadow-sm bg-[#A3E635]">
              +18% YoY
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyRevenue}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#047857" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gstGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700 }} />
              <YAxis
                tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                tick={{ fontSize: 10 }}
              />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#047857"
                strokeWidth={2}
                fill="url(#revenueGrad)"
                name="Revenue"
              />
              <Area
                type="monotone"
                dataKey="gst"
                stroke="#F97316"
                strokeWidth={2}
                fill="url(#gstGrad)"
                name="GST"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* GST Breakdown pie */}
        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            GST Breakdown
          </h2>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie
                data={gstBreakdown}
                cx="50%"
                cy="50%"
                outerRadius={60}
                dataKey="value"
                label={({ name, value }) => `${name} ${value}%`}
                labelLine={false}
              >
                {gstBreakdown.map((_, i) => (
                  <Cell
                    key={i}
                    fill={COLORS[i]}
                    stroke="black"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {gstBreakdown.map((item, i) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 border border-black"
                    style={{ background: COLORS[i] }}
                  />
                  <span className="font-bold">{item.name}</span>
                </div>
                <span className="font-black">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent invoices + Quick actions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Recent Invoices */}
        <div className="xl:col-span-2 nb-card">
          <div className="flex items-center justify-between px-5 py-4 border-b-2 border-black">
            <h2 className="font-display font-black text-base">
              Recent Invoices
            </h2>
            <Link
              href="/gst/invoices"
              className="text-xs font-black text-[#047857] hover:underline flex items-center gap-1"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y-2 divide-black/10">
            {recentInvoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="w-8 h-8 bg-[#047857] border-2 border-black flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-black">{inv.id}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {inv.customer}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-black">
                    {formatCurrency(inv.amount)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(inv.date)}
                  </p>
                </div>
                <span
                  className={cn(
                    "nb-badge text-xs",
                    statusColors[inv.status] || "nb-tag-white",
                  )}
                >
                  {inv.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "New Invoice",
                href: "/gst/invoices/new",
                color: "bg-[#047857]",
                icon: Receipt,
              },
              {
                label: "File GSTR-1",
                href: "/gst/gstr1",
                color: "bg-[#F97316]",
                icon: FileText,
              },
              {
                label: "Add Vendor",
                href: "/purchase/vendors/new",
                color: "bg-[#6366F1]",
                icon: Users,
              },
              {
                label: "Add Product",
                href: "/inventory/products/new",
                color: "bg-[#0D9488]",
                icon: Package,
              },
              {
                label: "Journal Entry",
                href: "/accounting/journals/new",
                color: "bg-[#A855F7]",
                icon: Building2,
              },
              {
                label: "File GSTR-3B",
                href: "/gst/gstr3b",
                color: "bg-[#EF4444]",
                icon: Zap,
              },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className={cn(
                    "nb-btn p-3 flex flex-col items-center gap-1.5 text-white text-xs font-black uppercase text-center",
                    action.color,
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {action.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
