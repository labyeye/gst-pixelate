"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Package,
  Plus,
  Search,
  Download,
  AlertTriangle,
  TrendingDown,
  Warehouse,
  BarChart3,
} from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

const products = [
  {
    id: "1",
    sku: "PROD-001",
    name: "Laptop HP EliteBook",
    category: "Electronics",
    hsn: "8471",
    gstRate: 18,
    sellingPrice: 85000,
    stock: 15,
    minStock: 5,
    unit: "NOS",
  },
  {
    id: "2",
    sku: "PROD-002",
    name: "Office Chair Ergonomic",
    category: "Furniture",
    hsn: "9401",
    gstRate: 18,
    sellingPrice: 12500,
    stock: 2,
    minStock: 5,
    unit: "NOS",
  },
  {
    id: "3",
    sku: "PROD-003",
    name: "A4 Copy Paper (Ream)",
    category: "Stationery",
    hsn: "4802",
    gstRate: 12,
    sellingPrice: 450,
    stock: 250,
    minStock: 50,
    unit: "REAM",
  },
  {
    id: "4",
    sku: "PROD-004",
    name: "Wireless Mouse",
    category: "Electronics",
    hsn: "8471",
    gstRate: 18,
    sellingPrice: 1200,
    stock: 45,
    minStock: 10,
    unit: "NOS",
  },
  {
    id: "5",
    sku: "PROD-005",
    name: "Desk Lamp LED",
    category: "Electronics",
    hsn: "9405",
    gstRate: 12,
    sellingPrice: 1800,
    stock: 0,
    minStock: 8,
    unit: "NOS",
  },
];

const warehouseStock = [
  {
    warehouse: "Main Warehouse",
    city: "Mumbai",
    products: 125,
    value: 2840000,
  },
  {
    warehouse: "Branch Store - Pune",
    city: "Pune",
    products: 48,
    value: 820000,
  },
  {
    warehouse: "Distribution Hub - Delhi",
    city: "New Delhi",
    products: 72,
    value: 1540000,
  },
];

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "products" | "warehouses" | "movements"
  >("products");

  const lowStock = products.filter((p) => p.stock <= p.minStock);
  const outOfStock = products.filter((p) => p.stock === 0);
  const totalValue = products.reduce((s, p) => s + p.stock * p.sellingPrice, 0);

  const filtered = products.filter(
    (p) =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-black text-2xl">Inventory</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Products, stock levels & warehouses
          </p>
        </div>
        <Link
          href="/inventory/products/new"
          className="nb-btn bg-[#047857] text-white px-4 py-2 text-sm font-black flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total Products",
            value: products.length.toString(),
            sub: "Active SKUs",
            color: "bg-[#047857]",
            icon: Package,
          },
          {
            label: "Stock Value",
            value: formatCurrency(totalValue),
            sub: "All warehouses",
            color: "bg-[#6366F1]",
            icon: BarChart3,
          },
          {
            label: "Low Stock",
            value: lowStock.length.toString(),
            sub: "Below minimum",
            color: "bg-[#F97316]",
            icon: AlertTriangle,
          },
          {
            label: "Out of Stock",
            value: outOfStock.length.toString(),
            sub: "Immediate reorder",
            color: "bg-[#EF4444]",
            icon: TrendingDown,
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

      {/* Low stock alerts */}
      {lowStock.length > 0 && (
        <div className="border-2 border-[#F97316] bg-[#FFF7ED] p-4 nb-shadow-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-[#F97316] text-sm">Low Stock Alert</p>
            <p className="text-sm mt-1">
              {lowStock.map((p) => p.name).join(", ")}{" "}
              {lowStock.some((p) => p.stock === 0)
                ? "— Some items are OUT OF STOCK"
                : ""}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-2 border-black nb-shadow-sm">
        {[
          { id: "products", label: "Products" },
          { id: "warehouses", label: "Warehouses" },
          { id: "movements", label: "Stock Movements" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "px-5 py-2.5 text-sm font-black border-r-2 border-black last:border-r-0",
              activeTab === tab.id
                ? "bg-[#047857] text-white"
                : "bg-white hover:bg-gray-50",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "products" && (
        <>
          <div className="flex border-2 border-black nb-shadow-sm bg-white items-center">
            <Search className="w-4 h-4 text-gray-400 ml-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="flex-1 px-2 py-2 text-sm bg-transparent focus:outline-none"
            />
          </div>

          <div className="nb-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-black bg-gray-50">
                    {[
                      "SKU",
                      "Product Name",
                      "Category",
                      "HSN",
                      "GST%",
                      "Selling Price",
                      "Stock",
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
                  {filtered.map((p) => {
                    const isLow = p.stock <= p.minStock && p.stock > 0;
                    const isOut = p.stock === 0;
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#047857]">
                          {p.sku}
                        </td>
                        <td className="px-4 py-3 font-bold">{p.name}</td>
                        <td className="px-4 py-3 text-sm">{p.category}</td>
                        <td className="px-4 py-3 font-mono text-xs">{p.hsn}</td>
                        <td className="px-4 py-3 text-center">{p.gstRate}%</td>
                        <td className="px-4 py-3 font-bold text-right">
                          {formatCurrency(p.sellingPrice)}
                        </td>
                        <td className="px-4 py-3 text-center font-black">
                          <span
                            className={cn(
                              isOut
                                ? "text-red-600"
                                : isLow
                                  ? "text-orange-500"
                                  : "text-[#047857]",
                            )}
                          >
                            {p.stock} {p.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "nb-badge text-xs",
                              isOut
                                ? "nb-tag-red"
                                : isLow
                                  ? "nb-tag-orange"
                                  : "nb-tag-green",
                            )}
                          >
                            {isOut
                              ? "OUT OF STOCK"
                              : isLow
                                ? "LOW STOCK"
                                : "IN STOCK"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "warehouses" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {warehouseStock.map((w) => (
            <div key={w.warehouse} className="nb-card p-5 nb-card-hover">
              <div className="w-10 h-10 bg-[#047857] border-2 border-black flex items-center justify-center mb-3">
                <Warehouse className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-display font-black text-base">
                {w.warehouse}
              </h3>
              <p className="text-sm text-muted-foreground">{w.city}</p>
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Products</span>
                  <span className="font-bold">{w.products}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stock Value</span>
                  <span className="font-black text-[#047857]">
                    {formatCurrency(w.value)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "movements" && (
        <div className="nb-card p-8 text-center text-muted-foreground">
          <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-bold">
            Stock movement history will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
