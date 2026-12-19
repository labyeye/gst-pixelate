import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { gstAPI, salesAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import { ArrowRightCircle, Plus } from "lucide-react";

interface Doc {
  _id: string;
  invoiceNumber: string;
  invoiceType: string;
  invoiceDate: string;
  customerName?: string;
  customerId?: { name: string };
  totalAmount: number;
  status: string;
  challanStockAction?: string;
}

export default function QuotesChallansPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [customers, setCustomers] = useState<{ _id: string; name: string }[]>([]);
  const [docType, setDocType] = useState<"QUOTATION" | "PROFORMA" | "DELIVERY_CHALLAN">("QUOTATION");
  const [customerId, setCustomerId] = useState("");
  const [challanStockAction, setChallanStockAction] = useState<"NONE" | "HOLD" | "DEDUCT">("NONE");
  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState("1");
  const [rate, setRate] = useState("");
  const [gstRate, setGstRate] = useState("0");

  const load = async () => {
    const [invRes, custRes] = await Promise.all([
      gstAPI.invoices({ limit: 50 }),
      salesAPI.listCustomers(),
    ]);
    const all: Doc[] = invRes.data.invoices || invRes.data || [];
    setDocs(all.filter((d) => ["QUOTATION", "PROFORMA", "DELIVERY_CHALLAN"].includes(d.invoiceType)));
    setCustomers(custRes.data.customers || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc || !rate) return;
    await gstAPI.createInvoice({
      invoiceType: docType,
      customerId: customerId || undefined,
      challanStockAction: docType === "DELIVERY_CHALLAN" ? challanStockAction : "NONE",
      invoiceDate: new Date().toISOString(),
      lineItems: [
        {
          description: desc,
          quantity: Number(qty) || 1,
          rate: Number(rate) || 0,
          gstRate: Number(gstRate) || 0,
        },
      ],
    });
    setDesc("");
    setRate("");
    load();
  };

  const handleConvert = async (id: string) => {
    await gstAPI.convertDocument(id);
    alert("Converted to Invoice / Bill of Supply!");
    load();
  };

  return (
    <AppLayout title="Quotations, Proforma & Delivery Challans">
      <div className="space-y-5">
        <form onSubmit={handleCreate} className="border-2 border-black p-4 bg-white space-y-3">
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Quotation / Proforma / Delivery Challan
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as typeof docType)}
              className="border-2 border-black px-3 py-2 text-sm bg-white"
            >
              <option value="QUOTATION">Quotation</option>
              <option value="PROFORMA">Proforma Invoice</option>
              <option value="DELIVERY_CHALLAN">Delivery Challan</option>
            </select>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="border-2 border-black px-3 py-2 text-sm bg-white"
            >
              <option value="">Select Customer</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            {docType === "DELIVERY_CHALLAN" && (
              <select
                value={challanStockAction}
                onChange={(e) => setChallanStockAction(e.target.value as typeof challanStockAction)}
                className="border-2 border-black px-3 py-2 text-sm bg-white"
              >
                <option value="NONE">Stock: No Change</option>
                <option value="HOLD">Stock: Hold</option>
                <option value="DEDUCT">Stock: Deduct Now</option>
              </select>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Item / Service description"
              className="border-2 border-black px-3 py-2 text-sm sm:col-span-2"
              required
            />
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Qty"
              className="border-2 border-black px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="₹ Rate"
                className="border-2 border-black px-3 py-2 text-sm flex-1"
                required
              />
              <input
                type="number"
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
                placeholder="GST%"
                className="border-2 border-black px-2 py-2 text-sm w-16"
              />
            </div>
          </div>
          <button type="submit" className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm font-bold">
            Create Document
          </button>
        </form>

        <div className="border-2 border-black bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b-2 border-black text-left">
              <tr>
                <th className="p-3">Number</th>
                <th className="p-3">Type</th>
                <th className="p-3">Party</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {docs.map((d) => (
                <tr key={d._id}>
                  <td className="p-3 font-mono font-bold">{d.invoiceNumber}</td>
                  <td className="p-3 text-xs font-semibold">{d.invoiceType.replace(/_/g, " ")}</td>
                  <td className="p-3">{d.customerId?.name || d.customerName || "Walk-in"}</td>
                  <td className="p-3 font-mono">{formatCurrency(d.totalAmount)}</td>
                  <td className="p-3 text-xs font-bold">{d.status}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleConvert(d._id)}
                      className="border border-black px-2.5 py-1 text-xs font-bold bg-[#FA731C] text-white inline-flex items-center gap-1"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" /> Convert to Invoice
                    </button>
                  </td>
                </tr>
              ))}
              {docs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground text-xs">
                    No quotations, proformas, or challans yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
