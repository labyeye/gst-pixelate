"use client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import {
  Users,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Building2,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

const signups = [
  { month: "Jan", companies: 12, revenue: 280000 },
  { month: "Feb", companies: 18, revenue: 392000 },
  { month: "Mar", companies: 24, revenue: 548000 },
  { month: "Apr", companies: 15, revenue: 342000 },
  { month: "May", companies: 31, revenue: 720000 },
  { month: "Jun", companies: 28, revenue: 648000 },
];

const planDistribution = [
  { plan: "STARTER", count: 1240, revenue: 1238760 },
  { plan: "GROWTH", count: 480, revenue: 1199520 },
  { plan: "ENTERPRISE", count: 42, revenue: 840000 },
];

const recentSignups = [
  {
    id: "1",
    company: "Acme Traders Pvt Ltd",
    gstin: "27AABCA1234F1Z1",
    plan: "GROWTH",
    date: "2026-06-03",
    status: "ACTIVE",
  },
  {
    id: "2",
    company: "TechVision Solutions",
    gstin: "29AABCT5678G1Z2",
    plan: "STARTER",
    date: "2026-06-02",
    status: "TRIAL",
  },
  {
    id: "3",
    company: "Global Exports Inc",
    gstin: "33AABCG9012H1Z3",
    plan: "ENTERPRISE",
    date: "2026-06-01",
    status: "ACTIVE",
  },
  {
    id: "4",
    company: "Mumbai Retail Hub",
    gstin: "27AABCM3456I1Z4",
    plan: "STARTER",
    date: "2026-05-31",
    status: "ACTIVE",
  },
  {
    id: "5",
    company: "Digital Infra Ltd",
    gstin: "07AABCD7890J1Z5",
    plan: "GROWTH",
    date: "2026-05-30",
    status: "SUSPENDED",
  },
];

const statusColors: Record<string, string> = {
  ACTIVE: "nb-tag-green",
  TRIAL: "nb-tag-yellow",
  SUSPENDED: "nb-tag-red",
  CANCELLED: "nb-tag-red",
};

const planColors: Record<string, string> = {
  STARTER: "nb-tag-teal",
  GROWTH: "nb-tag-orange",
  ENTERPRISE: "nb-tag-indigo",
};

export default function SuperAdminOverview() {
  const kpis = [
    {
      label: "Total Companies",
      value: "1,762",
      sub: "+28 this month",
      color: "bg-[#047857]",
      icon: Building2,
      trend: "up",
    },
    {
      label: "Monthly Revenue",
      value: formatCurrency(3278280),
      sub: "May 2026",
      color: "bg-[#6366F1]",
      icon: IndianRupee,
      trend: "up",
    },
    {
      label: "Active Trials",
      value: "284",
      sub: "Avg 6 days left",
      color: "bg-[#F97316]",
      icon: Users,
    },
    {
      label: "Churned",
      value: "12",
      sub: "This month",
      color: "bg-[#EF4444]",
      icon: TrendingDown,
      trend: "down",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">
            Platform Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            NestGST Super Admin · June 2026
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 border-2 border-[#047857] bg-[#F0FDF4] nb-shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-[#047857]" />
          <span className="text-xs font-black text-[#047857]">
            All systems operational
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="nb-card p-4 nb-card-hover">
              <div className="flex items-start justify-between mb-3">
                <div
                  className={cn(
                    "w-10 h-10 border-2 border-black flex items-center justify-center",
                    k.color,
                  )}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
                {k.trend && (
                  <span
                    className={cn(
                      "nb-badge text-xs",
                      k.trend === "up" ? "nb-tag-lime" : "nb-tag-red",
                    )}
                  >
                    {k.trend === "up" ? "↑" : "↓"}
                  </span>
                )}
              </div>
              <p className="font-display font-black text-2xl">{k.value}</p>
              <p className="text-xs font-black text-muted-foreground uppercase tracking-wider mt-0.5">
                {k.label}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            New Signups & Revenue — 2026
          </h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={signups}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                tick={{ fontSize: 10 }}
              />
              <Tooltip />
              <Bar
                yAxisId="left"
                dataKey="companies"
                fill="#047857"
                name="Signups"
                stroke="black"
                strokeWidth={1}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="revenue"
                stroke="#F97316"
                strokeWidth={2.5}
                name="Revenue"
                dot={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            Plan Distribution
          </h2>
          <div className="space-y-4 mt-6">
            {planDistribution.map((p) => {
              const total = planDistribution.reduce((s, r) => s + r.count, 0);
              const pct = Math.round((p.count / total) * 100);
              return (
                <div key={p.plan}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-black">{p.plan}</span>
                    <div className="flex gap-3 text-xs">
                      <span className="font-bold">{p.count} companies</span>
                      <span className="font-black text-[#047857]">
                        {formatCurrency(p.revenue)}/mo
                      </span>
                    </div>
                  </div>
                  <div className="h-6 bg-gray-100 border-2 border-black nb-shadow-sm">
                    <div
                      className="h-full bg-[#047857] border-r-2 border-black flex items-center justify-end pr-2"
                      style={{ width: `${pct}%` }}
                    >
                      <span className="text-xs font-black text-white">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent signups */}
      <div className="nb-card">
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-black">
          <h2 className="font-display font-black text-base">
            Recent Company Signups
          </h2>
          <Link
            href="/admin/tenants"
            className="text-xs font-black text-[#047857] hover:underline flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Company",
                  "GSTIN",
                  "Plan",
                  "Signup Date",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-left text-xs font-black uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {recentSignups.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-bold">{c.company}</td>
                  <td className="px-5 py-3 font-mono text-xs">{c.gstin}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn("nb-badge text-xs", planColors[c.plan])}
                    >
                      {c.plan}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm">{c.date}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn("nb-badge text-xs", statusColors[c.status])}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <button className="text-xs font-black text-[#047857] hover:underline">
                        View
                      </button>
                      {c.status !== "SUSPENDED" ? (
                        <button className="text-xs font-black text-[#EF4444] hover:underline">
                          Suspend
                        </button>
                      ) : (
                        <button className="text-xs font-black text-[#047857] hover:underline">
                          Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
