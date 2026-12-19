"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Send,
  RefreshCw,
  ChevronDown,
  Info,
} from "lucide-react";
import { gstAPI } from "@/lib/api";
import { formatCurrency, GST_MONTHS } from "@/lib/utils";
import { cn } from "@/lib/utils";

const FY_OPTIONS = ["2025-2026", "2024-2025", "2023-2024"];

const b2bData = [
  {
    gstin: "29AABCI4799L1Z7",
    name: "Infosys Limited",
    invoices: 3,
    taxable: 485000,
    igst: 43650,
    cgst: 0,
    sgst: 0,
  },
  {
    gstin: "27AAACT2727Q1ZW",
    name: "TCS",
    invoices: 5,
    taxable: 920000,
    igst: 0,
    cgst: 82800,
    sgst: 82800,
  },
  {
    gstin: "09AAACH2526D1ZD",
    name: "HCL Technologies",
    invoices: 2,
    taxable: 267000,
    igst: 0,
    cgst: 24030,
    sgst: 24030,
  },
];

const sections = [
  {
    id: "b2b",
    label: "B2B Invoices",
    desc: "Invoices to registered taxpayers",
    count: 10,
    icon: "🏢",
  },
  {
    id: "b2cl",
    label: "B2CL (Large)",
    desc: "Inter-state B2C > ₹2.5L",
    count: 2,
    icon: "📦",
  },
  {
    id: "b2cs",
    label: "B2CS (Small)",
    desc: "Intra-state & small B2C",
    count: 45,
    icon: "🛒",
  },
  {
    id: "cdnr",
    label: "Credit/Debit Notes",
    desc: "CDNR for registered parties",
    count: 1,
    icon: "📝",
  },
  {
    id: "exp",
    label: "Exports",
    desc: "Export invoices",
    count: 0,
    icon: "🌍",
  },
  {
    id: "hsn",
    label: "HSN Summary",
    desc: "Summary by HSN code",
    count: 8,
    icon: "📊",
  },
];

export default function GSTR1Page() {
  const [selectedFY, setSelectedFY] = useState("2025-2026");
  const [selectedPeriod, setSelectedPeriod] = useState("May");
  const [activeSection, setActiveSection] = useState("b2b");
  const [filing, setFiling] = useState(false);

  const { data: gstr1Data } = useQuery({
    queryKey: ["gstr1", selectedPeriod, selectedFY],
    queryFn: () => gstAPI.getGSTR1(selectedPeriod, selectedFY),
    enabled: false,
  });

  const summary = {
    taxable: 1780000,
    igst: 43650,
    cgst: 152610,
    sgst: 152610,
    cess: 0,
    totalTax: 348870,
    invoices: 57,
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">GSTR-1 Filing</h1>
          <p className="text-sm text-muted-foreground">
            Outward Supplies Return · Monthly
          </p>
        </div>
        <div className="flex gap-2">
          <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
            <Download className="w-4 h-4" /> Download JSON
          </button>
          <button
            onClick={() => setFiling(true)}
            className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> File GSTR-1
          </button>
        </div>
      </div>

      {/* Period selector */}
      <div className="nb-card p-4 flex flex-wrap gap-4 items-center">
        <div>
          <label className="block text-xs font-black uppercase tracking-wider mb-1">
            Financial Year
          </label>
          <select
            value={selectedFY}
            onChange={(e) => setSelectedFY(e.target.value)}
            className="px-3 py-2 border-2 border-black nb-shadow-sm font-bold text-sm focus:outline-none focus:border-[#047857] bg-white"
          >
            {FY_OPTIONS.map((fy) => (
              <option key={fy}>{fy}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-black uppercase tracking-wider mb-1">
            Period
          </label>
          <div className="flex border-2 border-black nb-shadow-sm">
            {GST_MONTHS.map((m) => (
              <button
                key={m}
                onClick={() => setSelectedPeriod(m)}
                className={cn(
                  "px-3 py-2 text-xs font-black border-r-2 border-black last:border-r-0 transition-colors",
                  selectedPeriod === m
                    ? "bg-[#047857] text-white"
                    : "bg-white hover:bg-gray-50",
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <button className="nb-btn bg-[#6366F1] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5 self-end">
          <RefreshCw className="w-4 h-4" /> Load Data
        </button>

        {/* Status indicator */}
        <div className="ml-auto flex items-center gap-2 px-4 py-2 border-2 border-[#F97316] bg-[#FFF7ED]">
          <AlertTriangle className="w-4 h-4 text-[#F97316]" />
          <span className="text-sm font-black text-[#F97316]">
            NOT FILED — Due Jun 11, 2026
          </span>
        </div>
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          {
            label: "Taxable Value",
            value: formatCurrency(summary.taxable),
            color: "border-[#047857]",
          },
          {
            label: "IGST",
            value: formatCurrency(summary.igst),
            color: "border-[#6366F1]",
          },
          {
            label: "CGST",
            value: formatCurrency(summary.cgst),
            color: "border-[#F97316]",
          },
          {
            label: "SGST",
            value: formatCurrency(summary.sgst),
            color: "border-[#F97316]",
          },
          {
            label: "Cess",
            value: formatCurrency(summary.cess),
            color: "border-gray-300",
          },
          {
            label: "Total Tax",
            value: formatCurrency(summary.totalTax),
            color: "border-[#047857] bg-[#F0FDF4]",
          },
        ].map((s) => (
          <div
            key={s.label}
            className={cn("border-2 p-3 bg-white nb-shadow-sm", s.color)}
          >
            <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              {s.label}
            </p>
            <p className="font-display font-black text-base mt-0.5">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sections & data */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Section nav */}
        <div className="nb-card divide-y-2 divide-black/10">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={cn(
                "w-full flex items-center gap-3 p-4 text-left transition-colors",
                activeSection === s.id
                  ? "bg-[#F0FDF4] border-l-4 border-[#047857]"
                  : "hover:bg-gray-50",
              )}
            >
              <span className="text-xl">{s.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black">{s.label}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {s.desc}
                </p>
              </div>
              <span
                className={cn(
                  "text-xs font-black px-1.5 py-0.5 border border-black",
                  s.count > 0
                    ? "bg-[#047857] text-white"
                    : "bg-gray-100 text-gray-400",
                )}
              >
                {s.count}
              </span>
            </button>
          ))}
        </div>

        {/* Section data */}
        <div className="xl:col-span-3 nb-card">
          <div className="px-5 py-4 border-b-2 border-black">
            <h2 className="font-display font-black text-base">
              {sections.find((s) => s.id === activeSection)?.label}
            </h2>
          </div>
          {activeSection === "b2b" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-black bg-gray-50">
                    {[
                      "GSTIN",
                      "Recipient",
                      "Invoices",
                      "Taxable",
                      "IGST",
                      "CGST",
                      "SGST",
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
                  {b2bData.map((row) => (
                    <tr key={row.gstin} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.gstin}
                      </td>
                      <td className="px-4 py-3 font-bold">{row.name}</td>
                      <td className="px-4 py-3 text-center font-bold">
                        {row.invoices}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">
                        {formatCurrency(row.taxable)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(row.igst)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(row.cgst)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(row.sgst)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-black bg-[#F0FDF4]">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 font-black text-sm">
                      TOTAL
                    </td>
                    <td className="px-4 py-3 text-center font-black">
                      {b2bData.reduce((s, r) => s + r.invoices, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-black">
                      {formatCurrency(
                        b2bData.reduce((s, r) => s + r.taxable, 0),
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-black">
                      {formatCurrency(b2bData.reduce((s, r) => s + r.igst, 0))}
                    </td>
                    <td className="px-4 py-3 text-right font-black">
                      {formatCurrency(b2bData.reduce((s, r) => s + r.cgst, 0))}
                    </td>
                    <td className="px-4 py-3 text-right font-black">
                      {formatCurrency(b2bData.reduce((s, r) => s + r.sgst, 0))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {activeSection !== "b2b" && (
            <div className="p-8 text-center text-muted-foreground">
              <p className="text-sm font-bold">
                No data for this section in the selected period.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
