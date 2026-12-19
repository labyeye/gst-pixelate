"use client";
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { formatCurrency, GST_MONTHS } from "@/lib/utils";
import { cn } from "@/lib/utils";

const itcLedger = [
  {
    period: "Apr 2026",
    opening: 45000,
    credited: 136800,
    utilized: 120000,
    closing: 61800,
  },
  {
    period: "May 2026",
    opening: 61800,
    credited: 149250,
    utilized: 135000,
    closing: 76050,
  },
  {
    period: "Jun 2026",
    opening: 76050,
    credited: 0,
    utilized: 0,
    closing: 76050,
  },
];

const itcSources = [
  {
    source: "Domestic Purchases (B2B)",
    cgst: 68400,
    sgst: 68400,
    igst: 0,
    total: 136800,
  },
  { source: "Import of Services", cgst: 0, sgst: 0, igst: 38500, total: 38500 },
  { source: "Import of Goods", cgst: 0, sgst: 0, igst: 0, total: 0 },
  { source: "ISD Credits", cgst: 0, sgst: 0, igst: 0, total: 0 },
];

const chartData = [
  { month: "Apr", credited: 136800, utilized: 120000 },
  { month: "May", credited: 149250, utilized: 135000 },
  { month: "Jun", credited: 0, utilized: 0 },
];

export default function ITCPage() {
  const [selectedFY] = useState("2025-2026");

  const totalCredited = itcLedger.reduce((s, r) => s + r.credited, 0);
  const totalUtilized = itcLedger.reduce((s, r) => s + r.utilized, 0);
  const closing = itcLedger[itcLedger.length - 1]?.closing || 0;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">ITC Ledger</h1>
          <p className="text-sm text-muted-foreground">
            Input Tax Credit tracking · FY {selectedFY}
          </p>
        </div>
        <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
          <Download className="w-4 h-4" /> Export
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="border-2 border-[#6366F1] bg-[#F5F3FF] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#6366F1]">
            Total ITC Credited
          </p>
          <p className="font-display font-black text-2xl mt-1">
            {formatCurrency(totalCredited)}
          </p>
        </div>
        <div className="border-2 border-[#047857] bg-[#F0FDF4] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#047857]">
            Total ITC Utilized
          </p>
          <p className="font-display font-black text-2xl mt-1">
            {formatCurrency(totalUtilized)}
          </p>
        </div>
        <div className="border-2 border-[#F97316] bg-[#FFF7ED] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#F97316]">
            Closing ITC Balance
          </p>
          <p className="font-display font-black text-2xl mt-1 text-[#F97316]">
            {formatCurrency(closing)}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="nb-card p-5">
        <h2 className="font-display font-black text-base mb-4">
          ITC Flow — Credited vs Utilized
        </h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fontWeight: 700 }} />
            <YAxis
              tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
              tick={{ fontSize: 10 }}
            />
            <Tooltip formatter={(v: any) => formatCurrency(v)} />
            <Bar
              dataKey="credited"
              fill="#6366F1"
              name="ITC Credited"
              stroke="black"
              strokeWidth={1}
            />
            <Bar
              dataKey="utilized"
              fill="#047857"
              name="ITC Utilized"
              stroke="black"
              strokeWidth={1}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Ledger table */}
      <div className="nb-card">
        <div className="px-5 py-4 border-b-2 border-black">
          <h2 className="font-display font-black text-base">
            ITC Ledger Statement
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Period",
                  "Opening Balance",
                  "ITC Credited",
                  "ITC Utilized",
                  "Closing Balance",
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
              {itcLedger.map((row) => (
                <tr key={row.period} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-black">{row.period}</td>
                  <td className="px-5 py-3 text-right">
                    {formatCurrency(row.opening)}
                  </td>
                  <td className="px-5 py-3 text-right font-bold text-[#6366F1]">
                    {formatCurrency(row.credited)}
                  </td>
                  <td className="px-5 py-3 text-right font-bold text-[#047857]">
                    {formatCurrency(row.utilized)}
                  </td>
                  <td className="px-5 py-3 text-right font-black">
                    {formatCurrency(row.closing)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ITC Sources */}
      <div className="nb-card">
        <div className="px-5 py-4 border-b-2 border-black">
          <h2 className="font-display font-black text-base">
            ITC by Source — Current Period
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {["Source", "CGST", "SGST", "IGST", "Total ITC"].map((h) => (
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
              {itcSources.map((s) => (
                <tr key={s.source} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-bold">{s.source}</td>
                  <td className="px-5 py-3 text-right">
                    {formatCurrency(s.cgst)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatCurrency(s.sgst)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {formatCurrency(s.igst)}
                  </td>
                  <td className="px-5 py-3 text-right font-black">
                    {formatCurrency(s.total)}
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
