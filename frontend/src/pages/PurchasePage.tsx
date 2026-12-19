import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { purchaseAPI, inventoryAPI } from "@/services/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Plus,
  Search,
  ShoppingCart,
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

interface Bill {
  _id: string;
  billNumber?: string;
  billDate: string;
  vendorId?: { name: string; gstin?: string };
  totalAmount: number;
  subTotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  paymentStatus: string;
}

interface Vendor {
  _id: string;
  name: string;
  gstin?: string;
  state?: string;
}
interface Product {
  _id: string;
  name: string;
  sku: string;
  hsnCode?: string;
  gstRate: number;
  purchasePrice: number;
  unit: string;
}

interface LineItem {
  productId: string;
  productName: string;
  hsnCode: string;
  quantity: number;
  rate: number;
  unit: string;
  gstRate: number;
  taxableAmount: number;
  igst: number;
  cgst: number;
  sgst: number;
  total: number;
}

const GST_RATES = [0, 3, 5, 12, 18, 28];

const PAYMENT_COLORS: Record<string, string> = {
  UNPAID: "border-2",
  PARTIAL: "border-2",
  PAID: "border-2",
};

const emptyItem = (): LineItem => ({
  productId: "",
  productName: "",
  hsnCode: "",
  quantity: 1,
  rate: 0,
  unit: "NOS",
  gstRate: 18,
  taxableAmount: 0,
  igst: 0,
  cgst: 0,
  sgst: 0,
  total: 0,
});

function calcLine(item: LineItem, isInterState: boolean): LineItem {
  const taxableAmount = +(item.quantity * item.rate).toFixed(2);
  const gstAmt = +((taxableAmount * item.gstRate) / 100).toFixed(2);
  const igst = isInterState ? gstAmt : 0;
  const cgst = isInterState ? 0 : +(gstAmt / 2).toFixed(2);
  const sgst = isInterState ? 0 : +(gstAmt / 2).toFixed(2);
  return {
    ...item,
    taxableAmount,
    igst,
    cgst,
    sgst,
    total: +(taxableAmount + gstAmt).toFixed(2),
  };
}

export default function PurchasePage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendorSearch, setVendorSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const [form, setForm] = useState({
    vendorId: "",
    billNumber: "",
    billDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    placeOfSupply: "",
    notes: "",
  });
  const [lineItems, setLineItems] = useState<LineItem[]>([emptyItem()]);
  const [saving, setSaving] = useState(false);

  const fetchBills = (p = 1) => {
    setLoading(true);
    purchaseAPI
      .bills({ page: p, limit: 20 })
      .then((r: any) => {
        setBills(r.data.bills);
        setTotal(r.data.total);
        setPages(Math.ceil(r.data.total / 20));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBills();
  }, []);

  useEffect(() => {
    if (!showModal) return;
    purchaseAPI
      .vendors(vendorSearch)
      .then((r: any) => setVendors(r.data))
      .catch(() => {});
  }, [showModal, vendorSearch]);

  useEffect(() => {
    if (!showModal) return;
    inventoryAPI
      .products({ q: productSearch, limit: 20 })
      .then((r: any) => setProducts(r.data.products))
      .catch(() => {});
  }, [showModal, productSearch]);

  const selectedVendor = vendors.find((v) => v._id === form.vendorId);
  // Detect inter-state: compare vendor state vs place of supply (or company state as fallback)
  const isInterState = !!(
    selectedVendor?.state &&
    form.placeOfSupply &&
    selectedVendor.state.toLowerCase() !== form.placeOfSupply.toLowerCase()
  );

  const updateLine = useCallback(
    (idx: number, patch: Partial<LineItem>) => {
      setLineItems((prev) => {
        const updated = { ...prev[idx], ...patch };
        return prev.map((it, i) =>
          i === idx ? calcLine(updated, isInterState) : it,
        );
      });
    },
    [isInterState],
  );

  const pickProduct = (idx: number, p: Product) => {
    updateLine(idx, {
      productId: p._id,
      productName: p.name,
      hsnCode: p.hsnCode || "",
      rate: p.purchasePrice,
      unit: p.unit,
      gstRate: p.gstRate,
    });
    setProductSearch("");
  };

  const totals = lineItems.reduce(
    (acc, it) => ({
      sub: acc.sub + it.taxableAmount,
      cgst: acc.cgst + it.cgst,
      sgst: acc.sgst + it.sgst,
      igst: acc.igst + it.igst,
      total: acc.total + it.total,
    }),
    { sub: 0, cgst: 0, sgst: 0, igst: 0, total: 0 },
  );

  const handleSave = async () => {
    if (!form.vendorId) return toast.error("Select a vendor");
    if (lineItems.every((it) => it.rate === 0))
      return toast.error("Add at least one item with a rate");
    setSaving(true);
    try {
      await purchaseAPI.createBill({
        ...form,
        lineItems: lineItems.filter((it) => it.rate > 0),
      });
      toast.success("Purchase bill created — stock updated");
      setShowModal(false);
      setForm({
        vendorId: "",
        billNumber: "",
        billDate: new Date().toISOString().slice(0, 10),
        dueDate: "",
        placeOfSupply: "",
        notes: "",
      });
      setLineItems([emptyItem()]);
      fetchBills();
    } catch (e: any) {
      toast.error(e?.message || "Failed to create bill");
    } finally {
      setSaving(false);
    }
  };

  const filtered = bills.filter(
    (b) =>
      !search ||
      b.billNumber?.toLowerCase().includes(search.toLowerCase()) ||
      b.vendorId?.name?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppLayout title="Purchase Bills">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bills..."
              className="flex-1 text-sm outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold">{total} bills</span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="border-2 bg-[#FA731C] text-white px-4 py-2 text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> New Bill
          </button>
        </div>

        {/* Table */}
        <div className="border-2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-[#EFF5FF]">
                  {[
                    "Bill #",
                    "Vendor",
                    "Date",
                    "Taxable",
                    "GST",
                    "Total",
                    "Payment",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-black border-r border-black/10 last:border-r-0"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i} className="border-b border-black/10">
                      {[...Array(7)].map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-gray-100 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-muted-foreground"
                    >
                      <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="font-semibold text-sm">
                        No purchase bills found
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((b) => (
                    <tr
                      key={b._id}
                      className="border-b border-black/10 hover:bg-[#EFF5FF] transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-bold text-[#FA731C]">
                        {b.billNumber || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">
                          {b.vendorId?.name || "—"}
                        </p>
                        {b.vendorId?.gstin && (
                          <p className="text-[10px] text-muted-foreground">
                            {b.vendorId.gstin}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(b.billDate)}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatCurrency(b.subTotal)}
                      </td>
                      <td className="px-4 py-3 text-green-700 font-semibold">
                        {formatCurrency(
                          b.cgstAmount + b.sgstAmount + b.igstAmount,
                        )}
                        <p className="text-[10px] text-muted-foreground">ITC</p>
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {formatCurrency(b.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`border-2 ${PAYMENT_COLORS[b.paymentStatus] || "bg-gray-200 text-black"}`}
                        >
                          {b.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t-2 border-black">
              <span className="text-xs font-semibold text-muted-foreground">
                Page {page} of {pages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setPage((p) => p - 1);
                    fetchBills(page - 1);
                  }}
                  disabled={page === 1}
                  className="border-2 bg-white px-2 py-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPage((p) => p + 1);
                    fetchBills(page + 1);
                  }}
                  disabled={page === pages}
                  className="border-2 bg-white px-2 py-1 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Bill Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="border-2 bg-white w-full max-w-3xl my-4">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">
                New Purchase Bill
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Header fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Vendor */}
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Vendor *
                  </label>
                  <div className="relative">
                    <input
                      value={
                        selectedVendor ? selectedVendor.name : vendorSearch
                      }
                      onChange={(e) => {
                        setVendorSearch(e.target.value);
                        setForm((f) => ({ ...f, vendorId: "" }));
                      }}
                      placeholder="Search vendor..."
                      className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#FA731C]"
                    />
                    {!form.vendorId && vendorSearch && vendors.length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-white border-2 border-black z-10 max-h-40 overflow-y-auto">
                        {vendors.slice(0, 6).map((v) => (
                          <button
                            key={v._id}
                            onClick={() => {
                              setForm((f) => ({ ...f, vendorId: v._id }));
                              setVendorSearch("");
                            }}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-[#EFF5FF] border-b border-black/10"
                          >
                            <p className="font-semibold">{v.name}</p>
                            {v.gstin && (
                              <p className="text-xs text-muted-foreground">
                                {v.gstin}
                              </p>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {[
                  {
                    key: "billNumber",
                    label: "Bill Number",
                    placeholder: "BILL-001",
                  },
                  { key: "billDate", label: "Bill Date *", type: "date" },
                  { key: "dueDate", label: "Due Date", type: "date" },
                  {
                    key: "placeOfSupply",
                    label: "Place of Supply",
                    placeholder: "Maharashtra",
                  },
                ].map(({ key, label, placeholder, type }) => (
                  <div key={key}>
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                      {label}
                    </label>
                    <input
                      type={type || "text"}
                      value={form[key as keyof typeof form]}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, [key]: e.target.value }))
                      }
                      placeholder={placeholder}
                      className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#FA731C]"
                    />
                  </div>
                ))}
              </div>

              {/* GST type indicator */}
              {selectedVendor && form.placeOfSupply && (
                <p
                  className={`text-xs border px-3 py-2 ${isInterState ? "border-orange-300 bg-orange-50 text-orange-700" : "border-blue-200 bg-blue-50 text-blue-700"}`}
                >
                  {isInterState
                    ? `Inter-state (vendor: ${selectedVendor.state} → ${form.placeOfSupply}) — IGST applies`
                    : `Intra-state (${form.placeOfSupply}) — CGST + SGST applies`}
                </p>
              )}

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Items
                  </p>
                  <button
                    onClick={() =>
                      setLineItems((prev) => [...prev, emptyItem()])
                    }
                    className="border-2 bg-white px-2 py-1 text-xs flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Row
                  </button>
                </div>

                <div className="space-y-2">
                  {lineItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="border-2 border-black p-3 space-y-2"
                    >
                      {/* Product search */}
                      <div className="relative">
                        <input
                          value={
                            item.productId
                              ? item.productName
                              : idx === lineItems.length - 1
                                ? productSearch
                                : item.productName
                          }
                          onChange={(e) => {
                            setProductSearch(e.target.value);
                            updateLine(idx, {
                              productId: "",
                              productName: e.target.value,
                            });
                          }}
                          placeholder="Search product or type name..."
                          className="w-full border border-black/30 px-2 py-1.5 text-sm outline-none focus:border-[#FA731C]"
                        />
                        {!item.productId &&
                          productSearch &&
                          products.length > 0 && (
                            <div className="absolute top-full left-0 right-0 bg-white border-2 border-black z-10 max-h-36 overflow-y-auto">
                              {products.slice(0, 5).map((p) => (
                                <button
                                  key={p._id}
                                  onClick={() => pickProduct(idx, p)}
                                  className="w-full text-left px-2 py-1.5 text-sm hover:bg-[#EFF5FF] border-b border-black/10"
                                >
                                  <span className="font-semibold">
                                    {p.name}
                                  </span>
                                  <span className="text-xs text-muted-foreground ml-2">
                                    {p.sku} · ₹{p.purchasePrice}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                      </div>

                      <div className="grid grid-cols-5 gap-2">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            HSN
                          </label>
                          <input
                            value={item.hsnCode}
                            onChange={(e) =>
                              updateLine(idx, { hsnCode: e.target.value })
                            }
                            className="w-full border border-black/30 px-2 py-1 text-xs outline-none"
                            placeholder="8471"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            Qty
                          </label>
                          <input
                            type="number"
                            min={0.01}
                            value={item.quantity}
                            onChange={(e) =>
                              updateLine(idx, { quantity: +e.target.value })
                            }
                            className="w-full border border-black/30 px-2 py-1 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            Rate (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={item.rate}
                            onChange={(e) =>
                              updateLine(idx, { rate: +e.target.value })
                            }
                            className="w-full border border-black/30 px-2 py-1 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            GST %
                          </label>
                          <select
                            value={item.gstRate}
                            onChange={(e) =>
                              updateLine(idx, { gstRate: +e.target.value })
                            }
                            className="w-full border border-black/30 px-2 py-1 text-xs outline-none bg-white"
                          >
                            {GST_RATES.map((r) => (
                              <option key={r} value={r}>
                                {r}%
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            Total
                          </label>
                          <p className="text-xs font-bold pt-1.5">
                            {formatCurrency(item.total)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <p className="text-[10px] text-muted-foreground">
                          Taxable: {formatCurrency(item.taxableAmount)} · CGST:{" "}
                          {formatCurrency(item.cgst)} · SGST:{" "}
                          {formatCurrency(item.sgst)}
                        </p>
                        {lineItems.length > 1 && (
                          <button
                            onClick={() =>
                              setLineItems((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-2 border-black p-4 bg-[#EFF5FF] space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-semibold">
                    Subtotal
                  </span>
                  <span className="font-bold">
                    {formatCurrency(totals.sub)}
                  </span>
                </div>
                {totals.cgst > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">CGST</span>
                    <span>{formatCurrency(totals.cgst)}</span>
                  </div>
                )}
                {totals.sgst > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">SGST</span>
                    <span>{formatCurrency(totals.sgst)}</span>
                  </div>
                )}
                {totals.igst > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">IGST</span>
                    <span>{formatCurrency(totals.igst)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base pt-1 border-t border-black/20">
                  <span className="font-bold">Total</span>
                  <span className="font-bold text-[#FA731C]">
                    {formatCurrency(totals.total)}
                  </span>
                </div>
                <p className="text-[10px] text-green-700 font-semibold">
                  ITC Claimable:{" "}
                  {formatCurrency(totals.cgst + totals.sgst + totals.igst)}
                </p>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Notes
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  rows={2}
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#FA731C] resize-none"
                  placeholder="Any notes..."
                />
              </div>
            </div>

            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setShowModal(false)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="border-2 bg-[#FA731C] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Create Bill + Update Stock"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
