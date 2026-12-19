"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Search,
  Download,
  Eye,
  TrendingUp,
  Users,
  Clock,
  IndianRupee,
  Upload,
  Sparkles,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const bills = [
  {
    id: "BILL-001",
    billNumber: "VEN/2026/001",
    date: "2026-05-30",
    vendor: "ABC Supplies Pvt Ltd",
    gstin: "27AABCA1234F1Z1",
    amount: 185000,
    gst: 28350,
    status: "PENDING",
    hasOCR: false,
  },
  {
    id: "BILL-002",
    billNumber: "TechCorp/May/45",
    date: "2026-05-28",
    vendor: "TechCorp India",
    gstin: "29AABCT5678G1Z2",
    amount: 94500,
    gst: 14490,
    status: "PAID",
    hasOCR: true,
  },
  {
    id: "BILL-003",
    billNumber: "RAW/2026/223",
    date: "2026-05-25",
    vendor: "Raw Materials Co.",
    gstin: "19AABCR9012H1Z3",
    amount: 320000,
    gst: 57600,
    status: "OVERDUE",
    hasOCR: false,
  },
  {
    id: "BILL-004",
    billNumber: "IT/Ser/2026/11",
    date: "2026-05-20",
    vendor: "IT Services Ltd",
    gstin: "07AABCI3456I1Z4",
    amount: 72000,
    gst: 12960,
    status: "PAID",
    hasOCR: true,
  },
];

const statusColors: Record<string, string> = {
  PENDING: "nb-tag-yellow",
  PAID: "nb-tag-green",
  OVERDUE: "nb-tag-red",
  DRAFT: "nb-tag-white",
};

export default function PurchasePage() {
  const [showOCR, setShowOCR] = useState(false);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">Purchase Bills</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage vendor invoices & ITC
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowOCR(true)}
            className="nb-btn bg-[#6366F1] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> AI OCR Scan
          </button>
          <Link
            href="/purchase/bills/new"
            className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Bill
          </Link>
        </div>
      </div>

      {/* OCR modal placeholder */}
      {showOCR && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowOCR(false)}
        >
          <div
            className="bg-white border-2 border-black nb-shadow-lg max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#6366F1] border-2 border-black flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-display font-black text-lg">
                  AI Bill Scanner
                </h2>
                <p className="text-xs text-muted-foreground">
                  Upload invoice PDF or image to auto-extract data
                </p>
              </div>
            </div>
            <div className="border-2 border-dashed border-black p-8 text-center mb-4 hover:bg-gray-50 cursor-pointer">
              <Upload className="w-8 h-8 mx-auto mb-2 text-[#6366F1]" />
              <p className="font-bold text-sm">Drop PDF or image here</p>
              <p className="text-xs text-muted-foreground mt-1">
                Supports PDF, JPG, PNG
              </p>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              AI will extract: Vendor, GSTIN, Invoice No., Amount, GST breakdown
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowOCR(false)}
                className="flex-1 py-2 border-2 border-black font-bold text-sm nb-btn"
              >
                Cancel
              </button>
              <button className="flex-1 py-2 bg-[#6366F1] text-white font-black text-sm nb-btn">
                Scan Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "This Month",
            value: formatCurrency(671500),
            sub: "4 bills",
            color: "bg-[#047857]",
            icon: IndianRupee,
          },
          {
            label: "ITC Claimable",
            value: formatCurrency(113400),
            sub: "From this month",
            color: "bg-[#6366F1]",
            icon: TrendingUp,
          },
          {
            label: "Overdue Bills",
            value: "1",
            sub: formatCurrency(320000),
            color: "bg-[#EF4444]",
            icon: Clock,
          },
          {
            label: "Active Vendors",
            value: "24",
            sub: "This FY",
            color: "bg-[#F97316]",
            icon: Users,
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
              <p className="text-xs text-muted-foreground mt-0.5">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="nb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Bill No.",
                  "Date",
                  "Vendor / GSTIN",
                  "Amount",
                  "GST (ITC)",
                  "Status",
                  "OCR",
                  "Actions",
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
              {bills.map((b) => (
                <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-black text-[#047857]">
                    {b.billNumber}
                  </td>
                  <td className="px-4 py-3">{formatDate(b.date)}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold">{b.vendor}</p>
                    <p className="text-xs font-mono text-muted-foreground">
                      {b.gstin}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-bold text-right">
                    {formatCurrency(b.amount)}
                  </td>
                  <td className="px-4 py-3 text-right text-[#6366F1] font-bold">
                    {formatCurrency(b.gst)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("nb-badge", statusColors[b.status])}>
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {b.hasOCR && (
                      <span className="nb-badge nb-tag-indigo text-xs">AI</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button className="w-7 h-7 border-2 border-black flex items-center justify-center hover:bg-gray-50 nb-shadow-sm">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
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
