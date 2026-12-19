"use client";
import { useState } from "react";
import Link from "next/link";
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
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Download,
  FileText,
  BarChart3,
  TrendingUp,
  Package,
  Users,
  Receipt,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

const monthlyData = [
  {
    month: "Apr",
    revenue: 840000,
    expenses: 620000,
    gst: 151200,
    profit: 220000,
  },
  {
    month: "May",
    revenue: 920000,
    expenses: 680000,
    gst: 165600,
    profit: 240000,
  },
  {
    month: "Jun",
    revenue: 780000,
    expenses: 590000,
    gst: 140400,
    profit: 190000,
  },
  {
    month: "Jul",
    revenue: 1050000,
    expenses: 740000,
    gst: 189000,
    profit: 310000,
  },
  {
    month: "Aug",
    revenue: 980000,
    expenses: 710000,
    gst: 176400,
    profit: 270000,
  },
  {
    month: "Sep",
    revenue: 1120000,
    expenses: 820000,
    gst: 201600,
    profit: 300000,
  },
  {
    month: "Oct",
    revenue: 1230000,
    expenses: 890000,
    gst: 221400,
    profit: 340000,
  },
  {
    month: "Nov",
    revenue: 1180000,
    expenses: 850000,
    gst: 212400,
    profit: 330000,
  },
  {
    month: "Dec",
    revenue: 1350000,
    expenses: 960000,
    gst: 243000,
    profit: 390000,
  },
  {
    month: "Jan",
    revenue: 1290000,
    expenses: 920000,
    gst: 232200,
    profit: 370000,
  },
  {
    month: "Feb",
    revenue: 1420000,
    expenses: 1010000,
    gst: 255600,
    profit: 410000,
  },
  {
    month: "Mar",
    revenue: 1560000,
    expenses: 1120000,
    gst: 280800,
    profit: 440000,
  },
];

const COLORS = ["#047857", "#F97316", "#6366F1", "#EF4444", "#0D9488"];

const reportCards = [
  {
    title: "Financial Reports",
    icon: BarChart3,
    items: ["P&L Statement", "Balance Sheet", "Cash Flow", "Trial Balance"],
    color: "#047857",
  },
  {
    title: "GST Reports",
    icon: Receipt,
    items: [
      "GSTR-1 Summary",
      "GSTR-3B Summary",
      "ITC Reconciliation",
      "HSN Summary",
    ],
    color: "#F97316",
  },
  {
    title: "Sales Reports",
    icon: TrendingUp,
    items: ["Sales Summary", "Customer Wise", "Product Wise", "Aging Report"],
    color: "#6366F1",
  },
  {
    title: "Inventory Reports",
    icon: Package,
    items: ["Stock Summary", "Movement Report", "Low Stock Alert", "Valuation"],
    color: "#0D9488",
  },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<
    "overview" | "gst" | "sales" | "finance"
  >("overview");

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "gst", label: "GST" },
    { id: "sales", label: "Sales" },
    { id: "finance", label: "Finance" },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">
            Reports & Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            FY 2025-26 · All branches
          </p>
        </div>
        <button className="nb-btn px-4 py-2 text-sm font-black bg-white flex items-center gap-1.5">
          <Download className="w-4 h-4" /> Export PDF
        </button>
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
          {/* Report shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {reportCards.map((rc) => {
              const Icon = rc.icon;
              return (
                <div key={rc.title} className="nb-card p-4 nb-card-hover">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-8 h-8 border-2 border-black flex items-center justify-center"
                      style={{ background: rc.color }}
                    >
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="font-display font-black text-sm">
                      {rc.title}
                    </h3>
                  </div>
                  <ul className="space-y-1.5">
                    {rc.items.map((item) => (
                      <li key={item}>
                        <button className="text-xs font-bold text-left w-full hover:text-[#047857] hover:underline flex items-center gap-1.5">
                          <FileText className="w-3 h-3 opacity-60" /> {item}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Summary chart */}
          <div className="nb-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-black text-base">
                Revenue vs Expenses vs GST (FY 2025-26)
              </h2>
              <div className="flex gap-3 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-[#047857] border border-black inline-block" />{" "}
                  Revenue
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-[#EF4444] border border-black inline-block" />{" "}
                  Expenses
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 bg-[#F97316] border border-black inline-block" />{" "}
                  GST
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyData} barGap={2}>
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
                <Bar
                  dataKey="revenue"
                  fill="#047857"
                  name="Revenue"
                  stroke="black"
                  strokeWidth={1}
                />
                <Bar
                  dataKey="expenses"
                  fill="#EF4444"
                  name="Expenses"
                  stroke="black"
                  strokeWidth={1}
                />
                <Bar
                  dataKey="gst"
                  fill="#F97316"
                  name="GST Collected"
                  stroke="black"
                  strokeWidth={1}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Profit trend */}
          <div className="nb-card p-5">
            <h2 className="font-display font-black text-base mb-4">
              Net Profit Trend
            </h2>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={monthlyData}>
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
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#047857"
                  strokeWidth={3}
                  name="Net Profit"
                  dot={{ fill: "#047857", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {(activeTab === "gst" ||
        activeTab === "sales" ||
        activeTab === "finance") && (
        <div className="nb-card p-8 text-center">
          <BarChart3 className="w-10 h-10 mx-auto mb-3 text-[#047857] opacity-60" />
          <p className="font-display font-black text-lg">
            Detailed {activeTab.toUpperCase()} reports
          </p>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Select a report type to generate with custom date range
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto">
            {reportCards
              .find((r) =>
                r.title
                  .toLowerCase()
                  .startsWith(activeTab === "finance" ? "fin" : activeTab),
              )
              ?.items.map((item) => (
                <button
                  key={item}
                  className="nb-btn bg-white px-3 py-2 text-xs font-black flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> {item}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
