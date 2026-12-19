"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Receipt,
  FileText,
} from "lucide-react";
import { gstAPI } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const mockInvoices = [
  {
    id: "1",
    invoiceNumber: "INV-25-00123",
    invoiceDate: "2026-06-01",
    customer: { name: "Tata Consultancy Services", gstin: "27AAACT2727Q1ZW" },
    totalAmount: 254800,
    cgstAmount: 22932,
    sgstAmount: 22932,
    igstAmount: 0,
    status: "CONFIRMED",
    paymentStatus: "PAID",
    placeOfSupply: "Maharashtra",
    invoiceType: "TAX_INVOICE",
  },
  {
    id: "2",
    invoiceNumber: "INV-25-00122",
    invoiceDate: "2026-05-30",
    customer: { name: "Infosys Limited", gstin: "29AABCI4799L1Z7" },
    totalAmount: 182500,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: 16425,
    status: "CONFIRMED",
    paymentStatus: "PENDING",
    placeOfSupply: "Karnataka",
    invoiceType: "TAX_INVOICE",
  },
  {
    id: "3",
    invoiceNumber: "INV-25-00121",
    invoiceDate: "2026-05-25",
    customer: { name: "Wipro Technologies", gstin: "29AAACW4982F1Z1" },
    totalAmount: 95000,
    cgstAmount: 7125,
    sgstAmount: 7125,
    igstAmount: 0,
    status: "CONFIRMED",
    paymentStatus: "OVERDUE",
    placeOfSupply: "Maharashtra",
    invoiceType: "TAX_INVOICE",
  },
  {
    id: "4",
    invoiceNumber: "INV-25-00120",
    invoiceDate: "2026-05-22",
    customer: { name: "HCL Technologies", gstin: "09AAACH2526D1ZD" },
    totalAmount: 320000,
    cgstAmount: 28800,
    sgstAmount: 28800,
    igstAmount: 0,
    status: "CONFIRMED",
    paymentStatus: "PAID",
    placeOfSupply: "Maharashtra",
    invoiceType: "TAX_INVOICE",
  },
  {
    id: "5",
    invoiceNumber: "INV-25-00119",
    invoiceDate: "2026-05-20",
    customer: { name: "Tech Mahindra", gstin: "27AAACP7481C1ZN" },
    totalAmount: 147000,
    cgstAmount: 11025,
    sgstAmount: 11025,
    igstAmount: 0,
    status: "DRAFT",
    paymentStatus: "PENDING",
    placeOfSupply: "Maharashtra",
    invoiceType: "TAX_INVOICE",
  },
];

const statusBadge: Record<string, string> = {
  DRAFT: "nb-tag-white",
  CONFIRMED: "nb-tag-blue",
  SENT: "nb-tag-indigo",
  PAID: "nb-tag-green",
  PARTIALLY_PAID: "nb-tag-orange",
  OVERDUE: "nb-tag-red",
  CANCELLED: "nb-tag-red",
};

const paymentBadge: Record<string, string> = {
  PENDING: "nb-tag-yellow",
  PARTIAL: "nb-tag-orange",
  PAID: "nb-tag-green",
  FAILED: "nb-tag-red",
  OVERDUE: "nb-tag-red",
};

const filterTabs = ["All", "Draft", "Confirmed", "Paid", "Overdue"];

export default function InvoicesPage() {
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = mockInvoices.filter((inv) => {
    if (
      search &&
      !inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) &&
      !inv.customer.name.toLowerCase().includes(search.toLowerCase())
    )
      return false;
    if (activeTab !== "All") {
      if (activeTab === "Draft" && inv.status !== "DRAFT") return false;
      if (activeTab === "Confirmed" && inv.status !== "CONFIRMED") return false;
      if (activeTab === "Paid" && inv.paymentStatus !== "PAID") return false;
      if (activeTab === "Overdue" && inv.paymentStatus !== "OVERDUE")
        return false;
    }
    return true;
  });

  const totalTaxable = filtered.reduce(
    (s, i) =>
      s +
      Number(i.totalAmount) -
      Number(i.cgstAmount || 0) -
      Number(i.sgstAmount || 0) -
      Number(i.igstAmount || 0),
    0,
  );
  const totalGST = filtered.reduce(
    (s, i) =>
      s +
      Number(i.cgstAmount || 0) +
      Number(i.sgstAmount || 0) +
      Number(i.igstAmount || 0),
    0,
  );
  const totalAmount = filtered.reduce((s, i) => s + Number(i.totalAmount), 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">GST Invoices</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} invoices
          </p>
        </div>
        <div className="flex gap-2">
          <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
            <Download className="w-4 h-4" /> Export
          </button>
          <Link
            href="/gst/invoices/new"
            className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Invoice
          </Link>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          {
            label: "Taxable Amount",
            value: formatCurrency(totalTaxable),
            color: "border-[#047857]",
          },
          {
            label: "Total GST",
            value: formatCurrency(totalGST),
            color: "border-[#F97316]",
          },
          {
            label: "Invoice Value",
            value: formatCurrency(totalAmount),
            color: "border-[#6366F1]",
          },
        ].map((s) => (
          <div
            key={s.label}
            className={cn("border-2 p-3 bg-white nb-shadow-sm", s.color)}
          >
            <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">
              {s.label}
            </p>
            <p className="font-display font-black text-xl mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex border-2 border-black nb-shadow-sm bg-white">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-2 text-sm font-black border-r-2 border-black last:border-r-0 transition-colors",
                activeTab === tab
                  ? "bg-[#047857] text-white"
                  : "hover:bg-gray-50",
              )}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex flex-1 border-2 border-black nb-shadow-sm bg-white items-center">
          <Search className="w-4 h-4 text-gray-400 ml-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number or customer..."
            className="flex-1 px-2 py-2 text-sm bg-transparent focus:outline-none"
          />
        </div>
      </div>

      {/* Invoice table */}
      <div className="nb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Invoice No.",
                  "Date",
                  "Customer / GSTIN",
                  "Place",
                  "Taxable",
                  "CGST",
                  "SGST",
                  "IGST",
                  "Total",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-black uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {filtered.map((inv) => {
                const taxable =
                  Number(inv.totalAmount) -
                  Number(inv.cgstAmount || 0) -
                  Number(inv.sgstAmount || 0) -
                  Number(inv.igstAmount || 0);
                return (
                  <tr
                    key={inv.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <p className="font-black text-[#047857]">
                        {inv.invoiceNumber}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {inv.invoiceType.replace("_", " ")}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold">{inv.customer.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        {inv.customer.gstin}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm">{inv.placeOfSupply}</td>
                    <td className="px-4 py-3 font-bold text-right">
                      {formatCurrency(taxable)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      {formatCurrency(Number(inv.cgstAmount))}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      {formatCurrency(Number(inv.sgstAmount))}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      {formatCurrency(Number(inv.igstAmount))}
                    </td>
                    <td className="px-4 py-3 font-black text-right">
                      {formatCurrency(Number(inv.totalAmount))}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span
                          className={cn(
                            "nb-badge text-xs",
                            statusBadge[inv.status],
                          )}
                        >
                          {inv.status}
                        </span>
                        <span
                          className={cn(
                            "nb-badge text-xs",
                            paymentBadge[inv.paymentStatus],
                          )}
                        >
                          {inv.paymentStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/gst/invoices/${inv.id}`}
                          className="w-7 h-7 border-2 border-black flex items-center justify-center hover:bg-gray-50 nb-shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <button className="w-7 h-7 border-2 border-black flex items-center justify-center hover:bg-gray-50 nb-shadow-sm">
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button className="w-7 h-7 border-2 border-[#EF4444] flex items-center justify-center hover:bg-red-50 nb-shadow-sm">
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
