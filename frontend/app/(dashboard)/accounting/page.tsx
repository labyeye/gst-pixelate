"use client";
import { useState } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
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
  BookOpen,
  TrendingUp,
  TrendingDown,
  Plus,
  Download,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const plData = [
  { month: "Apr", income: 840000, expense: 620000 },
  { month: "May", income: 920000, expense: 680000 },
  { month: "Jun", income: 780000, expense: 590000 },
  { month: "Jul", income: 1050000, expense: 740000 },
  { month: "Aug", income: 980000, expense: 710000 },
  { month: "Sep", income: 1120000, expense: 820000 },
  { month: "Oct", income: 1230000, expense: 890000 },
  { month: "Nov", income: 1180000, expense: 850000 },
  { month: "Dec", income: 1350000, expense: 960000 },
  { month: "Jan", income: 1290000, expense: 920000 },
  { month: "Feb", income: 1420000, expense: 1010000 },
  { month: "Mar", income: 1560000, expense: 1120000 },
];

const expenseBreakdown = [
  { name: "COGS", value: 45 },
  { name: "Salaries", value: 25 },
  { name: "Operating", value: 20 },
  { name: "Others", value: 10 },
];

const COLORS = ["#047857", "#F97316", "#6366F1", "#EF4444"];

const recentJournals = [
  {
    id: "JNL-001",
    date: "2026-06-01",
    desc: "Sales Invoice INV-25-00123",
    debit: "Accounts Receivable",
    credit: "Sales Revenue",
    amount: 254800,
    status: "POSTED",
  },
  {
    id: "JNL-002",
    date: "2026-05-30",
    desc: "Purchase Bill BILL-001",
    debit: "Purchase CGST",
    credit: "Accounts Payable",
    amount: 185000,
    status: "POSTED",
  },
  {
    id: "JNL-003",
    date: "2026-05-28",
    desc: "Salary June 2026",
    debit: "Salaries Expense",
    credit: "Bank",
    amount: 450000,
    status: "DRAFT",
  },
  {
    id: "JNL-004",
    date: "2026-05-25",
    desc: "Rent Payment - May",
    debit: "Rent Expense",
    credit: "Bank",
    amount: 85000,
    status: "POSTED",
  },
];

const balanceSheet = {
  assets: {
    "Cash & Bank": 1240000,
    "Accounts Receivable": 758000,
    Inventory: 620000,
    "Fixed Assets": 2100000,
  },
  liabilities: {
    "Accounts Payable": 485000,
    "GST Payable": 348870,
    "TDS Payable": 125000,
  },
  equity: { Capital: 2500000, "Retained Earnings": 1259130 },
};

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState<
    "overview" | "journals" | "pnl" | "bs"
  >("overview");

  const totalAssets = Object.values(balanceSheet.assets).reduce(
    (s, v) => s + v,
    0,
  );
  const totalLiabilities = Object.values(balanceSheet.liabilities).reduce(
    (s, v) => s + v,
    0,
  );
  const totalEquity = Object.values(balanceSheet.equity).reduce(
    (s, v) => s + v,
    0,
  );

  const totalRevenue = plData.reduce((s, d) => s + d.income, 0);
  const totalExpense = plData.reduce((s, d) => s + d.expense, 0);
  const netProfit = totalRevenue - totalExpense;

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "journals", label: "Journal Entries" },
    { id: "pnl", label: "P&L Statement" },
    { id: "bs", label: "Balance Sheet" },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">Accounting</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            FY 2025-26 · Double Entry Bookkeeping
          </p>
        </div>
        <div className="flex gap-2">
          <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
            <Download className="w-4 h-4" /> Export
          </button>
          <Link
            href="/accounting/journals/new"
            className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Journal Entry
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-2 border-black nb-shadow-sm">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "px-5 py-2.5 text-sm font-black border-r-2 border-black last:border-r-0 transition-colors",
              activeTab === tab.id
                ? "bg-[#047857] text-white"
                : "bg-white hover:bg-gray-50",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                label: "Total Revenue",
                value: formatCurrency(totalRevenue),
                trend: "up",
                icon: TrendingUp,
                color: "bg-[#047857]",
              },
              {
                label: "Total Expenses",
                value: formatCurrency(totalExpense),
                trend: "down",
                icon: TrendingDown,
                color: "bg-[#EF4444]",
              },
              {
                label: "Net Profit",
                value: formatCurrency(netProfit),
                trend: "up",
                icon: ArrowUpRight,
                color: "bg-[#6366F1]",
              },
              {
                label: "Total Assets",
                value: formatCurrency(totalAssets),
                icon: BookOpen,
                color: "bg-[#F97316]",
              },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="nb-card p-4 nb-card-hover">
                  <div
                    className={cn(
                      "w-9 h-9 border-2 border-black flex items-center justify-center mb-3",
                      k.color,
                    )}
                  >
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <p className="font-display font-black text-xl">{k.value}</p>
                  <p className="text-xs font-black text-muted-foreground uppercase tracking-wider mt-0.5">
                    {k.label}
                  </p>
                </div>
              );
            })}
          </div>

          {/* P&L chart */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 nb-card p-5">
              <h2 className="font-display font-black text-base mb-4">
                Income vs Expense — FY 2025-26
              </h2>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={plData}>
                  <defs>
                    <linearGradient id="incomeG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#047857" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fontWeight: 700 }}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                    tick={{ fontSize: 10 }}
                  />
                  <Tooltip formatter={(v: any) => formatCurrency(v)} />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#047857"
                    fill="url(#incomeG)"
                    strokeWidth={2}
                    name="Income"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    stroke="#EF4444"
                    fill="url(#expenseG)"
                    strokeWidth={2}
                    name="Expense"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="nb-card p-5">
              <h2 className="font-display font-black text-base mb-4">
                Expense Breakdown
              </h2>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    cx="50%"
                    cy="50%"
                    outerRadius={60}
                    dataKey="value"
                  >
                    {expenseBreakdown.map((_, i) => (
                      <Cell
                        key={i}
                        fill={COLORS[i]}
                        stroke="black"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {expenseBreakdown.map((item, i) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-1.5">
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
        </>
      )}

      {activeTab === "journals" && (
        <div className="nb-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-gray-50">
                  {[
                    "Entry No.",
                    "Date",
                    "Description",
                    "Debit A/c",
                    "Credit A/c",
                    "Amount",
                    "Status",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {recentJournals.map((j) => (
                  <tr key={j.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-black text-[#047857]">
                      {j.id}
                    </td>
                    <td className="px-4 py-3">{formatDate(j.date)}</td>
                    <td className="px-4 py-3 font-medium max-w-xs truncate">
                      {j.desc}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#047857]">
                      {j.debit}
                    </td>
                    <td className="px-4 py-3 text-sm text-[#EF4444]">
                      {j.credit}
                    </td>
                    <td className="px-4 py-3 font-bold text-right">
                      {formatCurrency(j.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "nb-badge",
                          j.status === "POSTED"
                            ? "nb-tag-green"
                            : "nb-tag-yellow",
                        )}
                      >
                        {j.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "bs" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Assets */}
          <div className="nb-card">
            <div className="px-5 py-3 border-b-2 border-black bg-[#F0FDF4]">
              <h2 className="font-display font-black text-base text-[#047857]">
                Assets
              </h2>
            </div>
            <div className="divide-y divide-black/10">
              {Object.entries(balanceSheet.assets).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <span className="text-sm font-medium">{k}</span>
                  <span className="font-bold">{formatCurrency(v)}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t-2 border-black bg-[#F0FDF4]">
              <span className="font-black">Total Assets</span>
              <span className="font-black text-[#047857]">
                {formatCurrency(totalAssets)}
              </span>
            </div>
          </div>
          {/* Liabilities + Equity */}
          <div className="space-y-4">
            <div className="nb-card">
              <div className="px-5 py-3 border-b-2 border-black bg-[#FFF7ED]">
                <h2 className="font-display font-black text-base text-[#F97316]">
                  Liabilities
                </h2>
              </div>
              <div className="divide-y divide-black/10">
                {Object.entries(balanceSheet.liabilities).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <span className="text-sm font-medium">{k}</span>
                    <span className="font-bold">{formatCurrency(v)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between px-5 py-3 border-t-2 border-black bg-[#FFF7ED]">
                <span className="font-black">Total Liabilities</span>
                <span className="font-black text-[#F97316]">
                  {formatCurrency(totalLiabilities)}
                </span>
              </div>
            </div>
            <div className="nb-card">
              <div className="px-5 py-3 border-b-2 border-black bg-[#F5F3FF]">
                <h2 className="font-display font-black text-base text-[#6366F1]">
                  Equity
                </h2>
              </div>
              <div className="divide-y divide-black/10">
                {Object.entries(balanceSheet.equity).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <span className="text-sm font-medium">{k}</span>
                    <span className="font-bold">{formatCurrency(v)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between px-5 py-3 border-t-2 border-black bg-[#F5F3FF]">
                <span className="font-black">Total Equity</span>
                <span className="font-black text-[#6366F1]">
                  {formatCurrency(totalEquity)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "pnl" && (
        <div className="nb-card">
          <div className="px-5 py-4 border-b-2 border-black">
            <h2 className="font-display font-black text-base">
              Profit & Loss Statement — FY 2025-26
            </h2>
          </div>
          <div className="p-5 space-y-4">
            {[
              {
                label: "Revenue",
                items: [
                  { name: "Sales Revenue", amount: totalRevenue },
                  { name: "Other Income", amount: 48000 },
                ],
                isIncome: true,
              },
              {
                label: "Expenses",
                items: [
                  { name: "Cost of Goods Sold", amount: totalExpense * 0.45 },
                  { name: "Salaries", amount: totalExpense * 0.25 },
                  { name: "Operating Expenses", amount: totalExpense * 0.2 },
                  { name: "Other Expenses", amount: totalExpense * 0.1 },
                ],
                isIncome: false,
              },
            ].map((section) => (
              <div key={section.label}>
                <h3
                  className={cn(
                    "font-display font-black text-sm uppercase tracking-wider px-4 py-2 border-2 border-black mb-2",
                    section.isIncome
                      ? "bg-[#F0FDF4] text-[#047857]"
                      : "bg-[#FEF2F2] text-[#EF4444]",
                  )}
                >
                  {section.label}
                </h3>
                {section.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex justify-between px-4 py-2 hover:bg-gray-50 border-b border-dashed border-black/10"
                  >
                    <span className="text-sm font-medium">{item.name}</span>
                    <span
                      className={cn(
                        "font-bold",
                        section.isIncome ? "text-[#047857]" : "text-[#EF4444]",
                      )}
                    >
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
            <div className="flex justify-between px-4 py-3 border-2 border-black bg-[#F0FDF4] font-black text-lg">
              <span>Net Profit</span>
              <span className="text-[#047857]">
                {formatCurrency(netProfit)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
