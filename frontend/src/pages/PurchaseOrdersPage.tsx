import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { purchaseOrderAPI, purchaseAPI, inventoryAPI } from "@/services/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Plus,
  Search,
  ClipboardList,
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  Truck,
  FileText,
} from "lucide-react";
import { toast } from "sonner";

interface PO {
  _id: string;
  orderNumber: string;
  orderDate: string;
  expectedDeliveryDate?: string;
  status: string;
  totalAmount: number;
  subTotal: number;
  vendorId?: { name: string; gstin?: string; mobile?: string };
  lineItems: POLine[];
  notes?: string;
  billIds?: { billNumber: string; totalAmount: number }[];
}

interface POLine {
  productId?: string;
  description: string;
  hsnSac?: string;
  quantity: number;
  receivedQty?: number;
  unit: string;
  rate: number;
  gstRate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

interface Vendor {
  _id: string;
  name: string;
  gstin?: string;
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

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "border-2",
  SENT: "border-2",
  ACKNOWLEDGED: "border-2",
  PARTIALLY_RECEIVED: "border-2",
  RECEIVED: "border-2",
  CANCELLED: "bg-gray-200 text-black",
};

const GST_RATES = [0, 3, 5, 12, 18, 28];
const UNITS = ["NOS", "KG", "LTR", "MTR", "BOX", "PCS", "SET", "REAM"];

const emptyLine = () => ({
  productId: "",
  description: "",
  hsnSac: "",
  quantity: 1,
  receivedQty: 0,
  unit: "NOS",
  rate: 0,
  gstRate: 18,
  taxableAmount: 0,
  cgst: 0,
  sgst: 0,
  igst: 0,
  total: 0,
});

function calcLine(item: POLine): POLine {
  const taxableAmount = +(item.quantity * item.rate).toFixed(2);
  const gstAmt = +((taxableAmount * item.gstRate) / 100).toFixed(2);
  const cgst = +(gstAmt / 2).toFixed(2);
  const sgst = cgst;
  return {
    ...item,
    taxableAmount,
    cgst,
    sgst,
    igst: 0,
    total: +(taxableAmount + gstAmt).toFixed(2),
  };
}

type Modal = "create" | "receive" | "view" | null;

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);

  const [modal, setModal] = useState<Modal>(null);
  const [selected, setSelected] = useState<PO | null>(null);

  // Create form state
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendorSearch, setVendorSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [form, setForm] = useState({
    vendorId: "",
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDeliveryDate: "",
    placeOfSupply: "",
    notes: "",
  });
  const [lineItems, setLineItems] = useState<POLine[]>([emptyLine()]);
  const [saving, setSaving] = useState(false);

  // Receive form
  const [receiveItems, setReceiveItems] = useState<
    { lineItemIndex: number; receivedQty: number }[]
  >([]);
  const [receiving, setReceiving] = useState(false);

  const fetchOrders = (p = 1) => {
    setLoading(true);
    purchaseOrderAPI
      .list({ page: p, limit: 20, status: statusFilter || undefined })
      .then((r: any) => {
        setOrders(r.data.orders);
        setTotal(r.data.total);
        setPages(r.data.pages || 1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  useEffect(() => {
    if (modal !== "create") return;
    purchaseAPI
      .vendors(vendorSearch)
      .then((r: any) => setVendors(r.data))
      .catch(() => {});
  }, [modal, vendorSearch]);

  useEffect(() => {
    if (modal !== "create") return;
    inventoryAPI
      .products({ q: productSearch, limit: 20 })
      .then((r: any) => setProducts(r.data.products))
      .catch(() => {});
  }, [modal, productSearch]);

  const selectedVendor = vendors.find((v) => v._id === form.vendorId);

  const updateLine = useCallback((idx: number, patch: Partial<POLine>) => {
    setLineItems((prev) =>
      prev.map((it, i) => (i === idx ? calcLine({ ...it, ...patch }) : it)),
    );
  }, []);

  const pickProduct = (idx: number, p: Product) => {
    updateLine(idx, {
      productId: p._id,
      description: p.name,
      hsnSac: p.hsnCode || "",
      rate: p.purchasePrice,
      unit: p.unit,
      gstRate: p.gstRate,
    });
    setProductSearch("");
    setActiveLineIdx(null);
  };

  const totals = lineItems.reduce(
    (acc, it) => ({
      sub: acc.sub + it.taxableAmount,
      gst: acc.gst + it.cgst + it.sgst + it.igst,
      total: acc.total + it.total,
    }),
    { sub: 0, gst: 0, total: 0 },
  );

  const openReceive = (po: PO) => {
    setSelected(po);
    setReceiveItems(
      po.lineItems.map((_, i) => ({
        lineItemIndex: i,
        receivedQty:
          po.lineItems[i].quantity - (po.lineItems[i].receivedQty || 0),
      })),
    );
    setModal("receive");
  };

  const handleCreate = async () => {
    if (!form.vendorId) return toast.error("Select a vendor");
    setSaving(true);
    try {
      await purchaseOrderAPI.create({
        ...form,
        lineItems: lineItems.filter((l) => l.rate > 0),
      });
      toast.success("Purchase order created");
      setModal(null);
      setForm({
        vendorId: "",
        orderDate: new Date().toISOString().slice(0, 10),
        expectedDeliveryDate: "",
        placeOfSupply: "",
        notes: "",
      });
      setLineItems([emptyLine()]);
      fetchOrders();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleReceive = async () => {
    if (!selected) return;
    setReceiving(true);
    try {
      await purchaseOrderAPI.receive(selected._id, {
        receivedItems: receiveItems,
      });
      toast.success("Stock received (GRN recorded)");
      setModal(null);
      fetchOrders();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setReceiving(false);
    }
  };

  const handleStatusChange = async (po: PO, status: string) => {
    try {
      await purchaseOrderAPI.updateStatus(po._id, status);
      toast.success(`Status updated to ${status}`);
      fetchOrders();
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    }
  };

  const filtered = orders.filter(
    (o) =>
      !search ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.vendorId?.name?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppLayout title="Purchase Orders">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-64">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PO or vendor..."
                className="flex-1 text-sm outline-none bg-transparent"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border-2 border-black px-3 py-2 text-sm outline-none bg-white"
            >
              <option value="">All Status</option>
              {[
                "DRAFT",
                "SENT",
                "ACKNOWLEDGED",
                "PARTIALLY_RECEIVED",
                "RECEIVED",
                "CANCELLED",
              ].map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold">{total} orders</span>
          </div>
          <button
            onClick={() => setModal("create")}
            className="border-2 bg-[#FA731C] text-white px-4 py-2 text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> New PO
          </button>
        </div>

        {/* Table */}
        <div className="border-2 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-[#EFF5FF]">
                  {[
                    "PO #",
                    "Vendor",
                    "Date",
                    "Expected",
                    "Amount",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider border-r border-black/10 last:border-r-0"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(6)].map((_, i) => (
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
                      <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="font-semibold text-sm">
                        No purchase orders
                      </p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((po) => (
                    <tr
                      key={po._id}
                      className="border-b border-black/10 hover:bg-[#EFF5FF] transition-colors"
                    >
                      <td className="px-4 py-3 font-bold text-[#FA731C]">
                        {po.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">
                          {po.vendorId?.name || "—"}
                        </p>
                        {po.vendorId?.gstin && (
                          <p className="text-[10px] text-muted-foreground">
                            {po.vendorId.gstin}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(po.orderDate)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {po.expectedDeliveryDate
                          ? formatDate(po.expectedDeliveryDate)
                          : "—"}
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {formatCurrency(po.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`border-2 ${STATUS_COLORS[po.status] || "bg-gray-200"}`}
                        >
                          {po.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          {po.status === "DRAFT" && (
                            <button
                              onClick={() => handleStatusChange(po, "SENT")}
                              className="border-2 bg-[#024BAB] text-white px-2 py-1 text-xs"
                            >
                              Send
                            </button>
                          )}
                          {[
                            "SENT",
                            "ACKNOWLEDGED",
                            "PARTIALLY_RECEIVED",
                          ].includes(po.status) && (
                            <button
                              onClick={() => openReceive(po)}
                              className="border-2 bg-green-600 text-white px-2 py-1 text-xs flex items-center gap-1"
                            >
                              <Truck className="w-3 h-3" /> Receive
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelected(po);
                              setModal("view");
                            }}
                            className="border-2 bg-white px-2 py-1 text-xs flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" /> View
                          </button>
                        </div>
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
                    fetchOrders(page - 1);
                  }}
                  disabled={page === 1}
                  className="border-2 bg-white px-2 py-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPage((p) => p + 1);
                    fetchOrders(page + 1);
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

      {/* ── Create PO Modal ── */}
      {modal === "create" && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="border-2 bg-white w-full max-w-3xl my-4">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">
                New Purchase Order
              </h2>
              <button
                onClick={() => setModal(null)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Vendor */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Vendor *
                </label>
                <div className="relative">
                  <input
                    value={selectedVendor ? selectedVendor.name : vendorSearch}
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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { key: "orderDate", label: "Order Date *", type: "date" },
                  {
                    key: "expectedDeliveryDate",
                    label: "Expected Delivery",
                    type: "date",
                  },
                  {
                    key: "placeOfSupply",
                    label: "Place of Supply",
                    placeholder: "Maharashtra",
                  },
                ].map(({ key, label, type, placeholder }) => (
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

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Items *
                  </p>
                  <button
                    onClick={() => setLineItems((p) => [...p, emptyLine()])}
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
                      <div className="relative">
                        <input
                          value={
                            item.productId
                              ? item.description
                              : activeLineIdx === idx
                                ? productSearch
                                : item.description
                          }
                          onChange={(e) => {
                            setProductSearch(e.target.value);
                            setActiveLineIdx(idx);
                            updateLine(idx, {
                              productId: "",
                              description: e.target.value,
                            });
                          }}
                          placeholder="Product name or search..."
                          className="w-full border border-black/30 px-2 py-1.5 text-sm outline-none focus:border-[#FA731C]"
                        />
                        {!item.productId &&
                          activeLineIdx === idx &&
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
                            value={item.hsnSac}
                            onChange={(e) =>
                              updateLine(idx, { hsnSac: e.target.value })
                            }
                            className="w-full border border-black/30 px-2 py-1 text-xs outline-none"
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
                            Rate ₹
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
                          Taxable: {formatCurrency(item.taxableAmount)} · GST:{" "}
                          {formatCurrency(item.cgst + item.sgst + item.igst)}
                        </p>
                        {lineItems.length > 1 && (
                          <button
                            onClick={() =>
                              setLineItems((p) => p.filter((_, i) => i !== idx))
                            }
                            className="text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-2 border-black p-3 bg-[#EFF5FF] mt-2 flex items-center justify-between">
                  <div className="text-sm space-x-4">
                    <span className="text-muted-foreground">
                      Subtotal: <strong>{formatCurrency(totals.sub)}</strong>
                    </span>
                    <span className="text-muted-foreground">
                      GST: <strong>{formatCurrency(totals.gst)}</strong>
                    </span>
                  </div>
                  <span className="font-bold text-base text-[#FA731C]">
                    Total: {formatCurrency(totals.total)}
                  </span>
                </div>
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
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setModal(null)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={saving}
                className="border-2 bg-[#FA731C] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Create Purchase Order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Receive Goods (GRN) Modal ── */}
      {modal === "receive" && selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="border-2 bg-white w-full max-w-lg my-4">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <div>
                <h2 className="font-display font-bold text-base">
                  Receive Goods (GRN)
                </h2>
                <p className="text-xs text-muted-foreground">
                  {selected.orderNumber} · {selected.vendorId?.name}
                </p>
              </div>
              <button
                onClick={() => setModal(null)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-muted-foreground">
                Enter quantities received. Stock will be updated and movement
                logged.
              </p>
              {selected.lineItems.map((line, idx) => {
                const pending = line.quantity - (line.receivedQty || 0);
                const recv = receiveItems[idx]?.receivedQty ?? pending;
                return (
                  <div key={idx} className="border-2 border-black p-3">
                    <p className="font-semibold text-sm">{line.description}</p>
                    <div className="flex items-center justify-between mt-2 gap-3">
                      <div className="text-xs text-muted-foreground">
                        <span>
                          Ordered:{" "}
                          <strong>
                            {line.quantity} {line.unit}
                          </strong>
                        </span>
                        <span className="ml-3">
                          Already received:{" "}
                          <strong>{line.receivedQty || 0}</strong>
                        </span>
                        <span className="ml-3">
                          Pending:{" "}
                          <strong
                            className={
                              pending > 0 ? "text-amber-600" : "text-green-600"
                            }
                          >
                            {pending}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs font-bold">
                          Receive now:
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={pending}
                          value={recv}
                          onChange={(e) =>
                            setReceiveItems((prev) =>
                              prev.map((it) =>
                                it.lineItemIndex === idx
                                  ? { ...it, receivedQty: +e.target.value }
                                  : it,
                              ),
                            )
                          }
                          className="w-20 border-2 border-black px-2 py-1 text-sm outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setModal(null)}
                className="border-2 bg-white px-4 py-2 text-sm flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleReceive}
                disabled={receiving}
                className="border-2 bg-green-600 text-white px-4 py-2 text-sm flex-1 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                {receiving ? "Recording..." : "Confirm GRN + Update Stock"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── View PO Modal ── */}
      {modal === "view" && selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="border-2 bg-white w-full max-w-lg my-4">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <div>
                <h2 className="font-display font-bold text-base">
                  {selected.orderNumber}
                </h2>
                <span
                  className={`border-2 text-xs${STATUS_COLORS[selected.status]}`}
                >
                  {selected.status.replace(/_/g, " ")}
                </span>
              </div>
              <button
                onClick={() => setModal(null)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground font-bold uppercase">
                    Vendor
                  </p>
                  <p className="font-semibold">{selected.vendorId?.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-bold uppercase">
                    Order Date
                  </p>
                  <p>{formatDate(selected.orderDate)}</p>
                </div>
                {selected.expectedDeliveryDate && (
                  <div>
                    <p className="text-xs text-muted-foreground font-bold uppercase">
                      Expected By
                    </p>
                    <p>{formatDate(selected.expectedDeliveryDate)}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-muted-foreground font-bold uppercase">
                    Amount
                  </p>
                  <p className="font-bold text-[#FA731C]">
                    {formatCurrency(selected.totalAmount)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-muted-foreground mb-2">
                  Items
                </p>
                <div className="divide-y divide-black/10 border-2 border-black">
                  {selected.lineItems.map((line, i) => (
                    <div
                      key={i}
                      className="px-3 py-2 flex items-center justify-between text-sm"
                    >
                      <div>
                        <p className="font-semibold">{line.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {line.quantity} {line.unit} @ ₹{line.rate}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">
                          {formatCurrency(line.total)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Received:{" "}
                          <span
                            className={
                              line.receivedQty === line.quantity
                                ? "text-green-600 font-bold"
                                : "text-amber-600 font-bold"
                            }
                          >
                            {line.receivedQty || 0}/{line.quantity}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {(selected.billIds?.length || 0) > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-muted-foreground mb-1">
                    Bills Raised
                  </p>
                  {selected.billIds?.map((b, i) => (
                    <p key={i} className="text-sm font-semibold text-[#FA731C]">
                      {b.billNumber} — {formatCurrency(b.totalAmount)}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
