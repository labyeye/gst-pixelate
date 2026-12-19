"use client";
import { useState } from "react";
import {
  RefreshCw,
  Send,
  Download,
  Info,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { formatCurrency, GST_MONTHS } from "@/lib/utils";
import { cn } from "@/lib/utils";

const FY_OPTIONS = ["2025-2026", "2024-2025", "2023-2024"];

const gstr3bData = {
  "3_1": {
    a: {
      desc: "Outward taxable supplies (other than zero rated, nil and exempted)",
      taxable: 1780000,
      igst: 43650,
      cgst: 152610,
      sgst: 152610,
      cess: 0,
    },
    b: {
      desc: "Outward taxable supplies (zero rated)",
      taxable: 0,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    c: {
      desc: "Other outward supplies (Nil rated, exempted)",
      taxable: 45000,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    d: {
      desc: "Inward supplies (liable to reverse charge)",
      taxable: 0,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    e: {
      desc: "Non-GST outward supplies",
      taxable: 12000,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
  },
  "4": {
    a: {
      desc: "ITC Available (Imports of goods)",
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    b: {
      desc: "ITC Available (Imports of services)",
      igst: 38500,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    c: {
      desc: "ITC Available (Inward supplies from registered persons)",
      igst: 0,
      cgst: 68400,
      sgst: 68400,
      cess: 0,
    },
    d: {
      desc: "ITC Reversed (Rule 42 & 43)",
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    e: {
      desc: "Net ITC Available",
      igst: 38500,
      cgst: 68400,
      sgst: 68400,
      cess: 0,
    },
  },
};

export default function GSTR3BPage() {
  const [selectedFY, setSelectedFY] = useState("2025-2026");
  const [selectedPeriod, setSelectedPeriod] = useState("May");

  const outputTax = 43650 + 152610 + 152610;
  const itcTotal = 38500 + 68400 + 68400;
  const netPayable = Math.max(0, outputTax - itcTotal);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">GSTR-3B Filing</h1>
          <p className="text-sm text-muted-foreground">
            Monthly Summary Return · Self Assessment
          </p>
        </div>
        <div className="flex gap-2">
          <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
            <Download className="w-4 h-4" /> Download
          </button>
          <button className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5">
            <Send className="w-4 h-4" /> Submit GSTR-3B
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
            className="px-3 py-2 border-2 border-black nb-shadow-sm font-bold text-sm focus:outline-none bg-white"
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
          <div className="flex border-2 border-black nb-shadow-sm flex-wrap">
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
        <div className="ml-auto flex items-center gap-2 px-4 py-2 border-2 border-[#F97316] bg-[#FFF7ED]">
          <AlertTriangle className="w-4 h-4 text-[#F97316]" />
          <span className="text-sm font-black text-[#F97316]">
            NOT FILED — Due Jun 20, 2026
          </span>
        </div>
      </div>

      {/* Net payable summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="border-2 border-[#F97316] bg-[#FFF7ED] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#F97316]">
            Output Tax Liability
          </p>
          <p className="font-display font-black text-2xl mt-1">
            {formatCurrency(outputTax)}
          </p>
        </div>
        <div className="border-2 border-[#6366F1] bg-[#F5F3FF] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#6366F1]">
            ITC Available
          </p>
          <p className="font-display font-black text-2xl mt-1">
            {formatCurrency(itcTotal)}
          </p>
        </div>
        <div className="border-2 border-[#047857] bg-[#F0FDF4] p-4 nb-shadow">
          <p className="text-xs font-black uppercase tracking-wider text-[#047857]">
            Net GST Payable
          </p>
          <p className="font-display font-black text-2xl mt-1 text-[#047857]">
            {formatCurrency(netPayable)}
          </p>
        </div>
      </div>

      {/* 3.1 Outward Supplies */}
      <div className="nb-card">
        <div className="px-5 py-3 border-b-2 border-black bg-gray-50">
          <h2 className="font-display font-black text-sm uppercase tracking-wider">
            3.1 — Details of Outward Supplies and Inward Supplies Liable to
            Reverse Charge
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-white">
                {[
                  "",
                  "Description",
                  "Total Taxable Value",
                  "IGST",
                  "CGST",
                  "SGST/UTGST",
                  "Cess",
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
              {Object.entries(gstr3bData["3_1"]).map(([key, row]: any) => (
                <tr key={key} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-black text-[#047857]">
                    {key.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-sm max-w-xs">{row.desc}</td>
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
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.cess)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. ITC */}
      <div className="nb-card">
        <div className="px-5 py-3 border-b-2 border-black bg-gray-50">
          <h2 className="font-display font-black text-sm uppercase tracking-wider">
            4 — Eligible ITC
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-white">
                {["", "Description", "IGST", "CGST", "SGST/UTGST", "Cess"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {Object.entries(gstr3bData["4"]).map(([key, row]: any) => (
                <tr
                  key={key}
                  className={cn(
                    "hover:bg-gray-50",
                    key === "e" && "bg-[#F0FDF4] font-black",
                  )}
                >
                  <td className="px-4 py-3 font-black text-[#047857]">
                    {key.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-sm max-w-xs">{row.desc}</td>
                  <td className="px-4 py-3 text-right font-bold">
                    {formatCurrency(row.igst)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.cgst)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.sgst)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(row.cess)}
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
