"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
} from "recharts";
import {
  Receipt,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  IndianRupee,
  Zap,
  Download,
} from "lucide-react";
import { gstAPI } from "@/lib/api";
import { formatCurrency, formatDate, GST_MONTHS } from "@/lib/utils";
import { cn } from "@/lib/utils";

const currentFY = "2025-2026";

const gstData = [
  { month: "Apr", igst: 45000, cgst: 82000, sgst: 82000, itc: 55000 },
  { month: "May", igst: 52000, cgst: 89000, sgst: 89000, itc: 62000 },
  { month: "Jun", igst: 38000, cgst: 74000, sgst: 74000, itc: 48000 },
  { month: "Jul", igst: 61000, cgst: 95000, sgst: 95000, itc: 71000 },
  { month: "Aug", igst: 55000, cgst: 90000, sgst: 90000, itc: 65000 },
  { month: "Sep", igst: 68000, cgst: 104000, sgst: 104000, itc: 79000 },
  { month: "Oct", igst: 72000, cgst: 112000, sgst: 112000, itc: 85000 },
  { month: "Nov", igst: 65000, cgst: 108000, sgst: 108000, itc: 78000 },
  { month: "Dec", igst: 81000, cgst: 124000, sgst: 124000, itc: 94000 },
  { month: "Jan", igst: 75000, cgst: 118000, sgst: 118000, itc: 88000 },
  { month: "Feb", igst: 84000, cgst: 130000, sgst: 130000, itc: 97000 },
  { month: "Mar", igst: 92000, cgst: 142000, sgst: 142000, itc: 105000 },
];

const returnStatus = [
  {
    type: "GSTR-1",
    period: "Mar 2026",
    dueDate: "2026-04-11",
    status: "FILED",
    arn: "AA2603270134958",
  },
  {
    type: "GSTR-3B",
    period: "Mar 2026",
    dueDate: "2026-04-20",
    status: "FILED",
    arn: "AA2604012345678",
  },
  {
    type: "GSTR-1",
    period: "Apr 2026",
    dueDate: "2026-05-11",
    status: "FILED",
    arn: "AA2605054567890",
  },
  {
    type: "GSTR-3B",
    period: "Apr 2026",
    dueDate: "2026-05-20",
    status: "FILED",
    arn: "AA2606049876543",
  },
  {
    type: "GSTR-1",
    period: "May 2026",
    dueDate: "2026-06-11",
    status: "PENDING",
    arn: null,
  },
  {
    type: "GSTR-3B",
    period: "May 2026",
    dueDate: "2026-06-20",
    status: "PENDING",
    arn: null,
  },
];

export default function GSTDashboardPage() {
  const [selectedPeriod, setSelectedPeriod] = useState("Mar");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">GST Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            FY {currentFY} · GSTIN: 27AAPFU0939F1ZV
          </p>
        </div>
        <div className="flex gap-2">
          <button className="nb-btn px-4 py-2 text-sm font-black flex items-center gap-2 bg-white">
            <Download className="w-4 h-4" /> Export
          </button>
          <Link
            href="/gst/invoices/new"
            className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-2"
          >
            <Receipt className="w-4 h-4" /> New Invoice
          </Link>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total Output GST",
            value: formatCurrency(2469600),
            sub: "FY 2025-26",
            color: "bg-[#047857]",
            icon: IndianRupee,
          },
          {
            label: "ITC Claimed",
            value: formatCurrency(1927200),
            sub: "FY 2025-26",
            color: "bg-[#6366F1]",
            icon: TrendingUp,
          },
          {
            label: "Net GST Payable",
            value: formatCurrency(542400),
            sub: "After ITC offset",
            color: "bg-[#F97316]",
            icon: Receipt,
          },
          {
            label: "Returns Filed",
            value: "24 / 24",
            sub: "On time",
            color: "bg-[#0D9488]",
            icon: CheckCircle2,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="nb-card p-4 nb-card-hover">
              <div
                className={cn(
                  "w-9 h-9 border-2 border-black flex items-center justify-center mb-3",
                  card.color,
                )}
              >
                <Icon className="w-4 h-4 text-white" />
              </div>
              <p className="font-display font-black text-xl">{card.value}</p>
              <p className="text-xs font-black text-muted-foreground uppercase tracking-wider mt-0.5">
                {card.label}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Return filing status */}
      <div className="nb-card">
        <div className="px-5 py-4 border-b-2 border-black flex items-center justify-between">
          <h2 className="font-display font-black text-base">
            Return Filing Status
          </h2>
          <span className="text-xs font-black px-2 py-1 border-2 border-black nb-shadow-sm bg-[#A3E635]">
            100% On Time
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Return Type",
                  "Period",
                  "Due Date",
                  "Status",
                  "ARN",
                  "Action",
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
              {returnStatus.map((r, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-black text-sm">{r.type}</td>
                  <td className="px-5 py-3 text-sm font-medium">{r.period}</td>
                  <td className="px-5 py-3 text-sm">{formatDate(r.dueDate)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "nb-badge",
                        r.status === "FILED" ? "nb-tag-green" : "nb-tag-yellow",
                      )}
                    >
                      {r.status === "FILED" ? "✓ FILED" : "⚡ PENDING"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs font-mono text-muted-foreground">
                    {r.arn || "—"}
                  </td>
                  <td className="px-5 py-3">
                    {r.status === "PENDING" ? (
                      <Link
                        href={`/gst/${r.type.toLowerCase().replace("-", "")}`}
                        className="text-xs font-black text-[#F97316] hover:underline flex items-center gap-1"
                      >
                        File Now <ArrowRight className="w-3 h-3" />
                      </Link>
                    ) : (
                      <button className="text-xs font-bold text-[#047857] hover:underline">
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST tax chart */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            Monthly Tax Outflow
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={gstData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700 }} />
              <YAxis
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                tick={{ fontSize: 10 }}
              />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Bar
                dataKey="igst"
                fill="#047857"
                name="IGST"
                stroke="black"
                strokeWidth={1}
              />
              <Bar
                dataKey="cgst"
                fill="#F97316"
                name="CGST"
                stroke="black"
                strokeWidth={1}
              />
              <Bar
                dataKey="sgst"
                fill="#6366F1"
                name="SGST"
                stroke="black"
                strokeWidth={1}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="nb-card p-5">
          <h2 className="font-display font-black text-base mb-4">
            Tax vs ITC Trend
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={gstData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700 }} />
              <YAxis
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                tick={{ fontSize: 10 }}
              />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Line
                type="monotone"
                dataKey="cgst"
                stroke="#047857"
                strokeWidth={2.5}
                name="CGST+SGST"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="itc"
                stroke="#F97316"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                name="ITC"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
