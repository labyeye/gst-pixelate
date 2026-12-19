"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Search,
  Download,
  Eye,
  TrendingUp,
  Package,
  Users,
  IndianRupee,
  Clock,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const orders = [
  {
    id: "SO-001",
    date: "2026-06-01",
    customer: "TCS Limited",
    items: 5,
    amount: 245000,
    status: "DELIVERED",
  },
  {
    id: "SO-002",
    date: "2026-05-28",
    customer: "Infosys Ltd",
    items: 3,
    amount: 128500,
    status: "CONFIRMED",
  },
  {
    id: "SO-003",
    date: "2026-05-25",
    customer: "Wipro Tech",
    items: 8,
    amount: 382000,
    status: "PENDING",
  },
  {
    id: "SO-004",
    date: "2026-05-20",
    customer: "HCL Corp",
    items: 2,
    amount: 54000,
    status: "DRAFT",
  },
  {
    id: "SO-005",
    date: "2026-05-18",
    customer: "Tech Mahindra",
    items: 4,
    amount: 196000,
    status: "CANCELLED",
  },
];

const statusColors: Record<string, string> = {
  DELIVERED: "nb-tag-green",
  CONFIRMED: "nb-tag-blue",
  PENDING: "nb-tag-yellow",
  DRAFT: "nb-tag-white",
  CANCELLED: "nb-tag-red",
};

export default function SalesPage() {
  const [search, setSearch] = useState("");

  const kpis = [
    {
      label: "Total Orders",
      value: "127",
      sub: "This month",
      color: "bg-[#047857]",
      icon: ShoppingCart,
    },
    {
      label: "Revenue",
      value: formatCurrency(2840000),
      sub: "This month",
      color: "bg-[#6366F1]",
      icon: IndianRupee,
    },
    {
      label: "Customers",
      value: "48",
      sub: "Active",
      color: "bg-[#F97316]",
      icon: Users,
    },
    {
      label: "Pending",
      value: "23",
      sub: "Awaiting confirmation",
      color: "bg-[#EF4444]",
      icon: Clock,
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">Sales Orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your sales pipeline
          </p>
        </div>
        <Link
          href="/sales/orders/new"
          className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> New Order
        </Link>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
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

      <div className="flex gap-3">
        <div className="flex-1 flex border-2 border-black nb-shadow-sm bg-white items-center">
          <Search className="w-4 h-4 text-gray-400 ml-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders..."
            className="flex-1 px-2 py-2 text-sm bg-transparent focus:outline-none"
          />
        </div>
        <button className="nb-btn px-3 py-2 text-sm font-black flex items-center gap-1.5 bg-white">
          <Download className="w-4 h-4" /> Export
        </button>
      </div>

      <div className="nb-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-black bg-gray-50">
                {[
                  "Order No.",
                  "Date",
                  "Customer",
                  "Items",
                  "Amount",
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
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3 font-black text-[#047857]">
                    {o.id}
                  </td>
                  <td className="px-5 py-3">{formatDate(o.date)}</td>
                  <td className="px-5 py-3 font-bold">{o.customer}</td>
                  <td className="px-5 py-3 text-center">{o.items}</td>
                  <td className="px-5 py-3 font-bold text-right">
                    {formatCurrency(o.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <span className={cn("nb-badge", statusColors[o.status])}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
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
