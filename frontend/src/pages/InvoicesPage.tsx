import { useEffect, useState, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { gstAPI } from "@/services/api";
import { buildInvoiceHTML } from "@/lib/buildInvoiceHTML";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Plus,
  Search,
  FileText,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  FileSpreadsheet,
  X,
  Trash2,
} from "lucide-react";

interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  invoiceType: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  customerId?: { name: string; gstin?: string };
}

interface Customer {
  _id: string;
  name: string;
  gstin?: string;
  state?: string;
}

interface LineItem {
  description: string;
  hsnSac: string;
  quantity: number;
  rate: number;
  discount: number;
  gstRate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu & Kashmir",
  "Ladakh",
  "Puducherry",
  "Chandigarh",
];

const GST_RATES = [0, 5, 12, 18, 28];

const PAYMENT_STATUS_STYLE: Record<string, string> = {
  PAID: "bg-green-100 text-green-800 border-green-300",
  PARTIAL: "bg-yellow-100 text-yellow-800 border-yellow-300",
  PENDING: "bg-red-100 text-red-800 border-red-300",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700 border-gray-300",
  CONFIRMED: "bg-blue-100 text-blue-800 border-blue-300",
  PAID: "bg-green-100 text-green-800 border-green-300",
  OVERDUE: "bg-red-100 text-red-800 border-red-300",
  CANCELLED: "bg-gray-200 text-gray-500 border-gray-300",
};

function calcLine(
  item: Omit<LineItem, "taxableAmount" | "cgst" | "sgst" | "igst" | "total">,
  isInterState: boolean,
): LineItem {
  const taxable = +(
    item.quantity *
    item.rate *
    (1 - (item.discount || 0) / 100)
  ).toFixed(2);
  const gstAmt = +((taxable * item.gstRate) / 100).toFixed(2);
  const cgst = isInterState ? 0 : +(gstAmt / 2).toFixed(2);
  const sgst = isInterState ? 0 : +(gstAmt / 2).toFixed(2);
  const igst = isInterState ? gstAmt : 0;
  return {
    ...item,
    taxableAmount: taxable,
    cgst,
    sgst,
    igst,
    total: +(taxable + gstAmt).toFixed(2),
  };
}

function emptyLine(): LineItem {
  return {
    description: "",
    hsnSac: "",
    quantity: 1,
    rate: 0,
    discount: 0,
    gstRate: 18,
    taxableAmount: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    total: 0,
  };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── New Invoice Modal ───────────────────────────────────────────────────────
function NewInvoiceModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [custSearch, setCustSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [showCustDrop, setShowCustDrop] = useState(false);
  const [invoiceDate, setInvoiceDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("Maharashtra");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineItem[]>([emptyLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const custRef = useRef<HTMLDivElement>(null);

  const isInterState = selectedCustomer?.state
    ? selectedCustomer.state !== placeOfSupply
    : false;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (custRef.current && !custRef.current.contains(e.target as Node))
        setShowCustDrop(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    gstAPI
      .customers(custSearch)
      .then((r) => setCustomers(r.data))
      .catch(() => {});
  }, [custSearch]);

  const updateLine = (i: number, partial: Partial<LineItem>) => {
    setLines((prev) => {
      const updated = { ...prev[i], ...partial };
      const recalculated = calcLine(updated, isInterState);
      const next = [...prev];
      next[i] = recalculated;
      return next;
    });
  };

  const subTotal = +lines.reduce((s, l) => s + l.taxableAmount, 0).toFixed(2);
  const totalCGST = +lines.reduce((s, l) => s + l.cgst, 0).toFixed(2);
  const totalSGST = +lines.reduce((s, l) => s + l.sgst, 0).toFixed(2);
  const totalIGST = +lines.reduce((s, l) => s + l.igst, 0).toFixed(2);
  const rawTotal = subTotal + totalCGST + totalSGST + totalIGST;
  const roundOff = +(Math.round(rawTotal) - rawTotal).toFixed(2);
  const totalAmount = +(rawTotal + roundOff).toFixed(2);

  const handleSubmit = async () => {
    if (!placeOfSupply) return setError("Place of supply is required");
    if (lines.some((l) => !l.description || l.rate <= 0))
      return setError("Fill all line items");
    setSaving(true);
    setError("");
    try {
      await gstAPI.createInvoice({
        customerId: selectedCustomer?._id,
        invoiceDate,
        dueDate: dueDate || undefined,
        placeOfSupply,
        notes,
        lineItems: lines.map((l) => ({
          description: l.description,
          hsnSac: l.hsnSac,
          quantity: l.quantity,
          rate: l.rate,
          discount: l.discount,
          gstRate: l.gstRate,
        })),
      });
      onCreated();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to create invoice";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 overflow-y-auto py-6">
      <div className="bg-white border-2 border-black w-full max-w-4xl mx-4 relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black px-5 py-4 bg-[#024BAB]">
          <h2 className="font-display font-bold text-lg text-white">
            New Tax Invoice
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Customer + Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Customer search */}
            <div ref={custRef}>
              <label className="block text-sm font-bold mb-1.5">Customer</label>
              <div className="relative">
                <input
                  value={selectedCustomer ? selectedCustomer.name : custSearch}
                  onChange={(e) => {
                    setCustSearch(e.target.value);
                    setSelectedCustomer(null);
                    setShowCustDrop(true);
                  }}
                  onFocus={() => setShowCustDrop(true)}
                  placeholder="Search customer..."
                  className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
                />
                {showCustDrop && customers.length > 0 && (
                  <div className="absolute z-10 w-full bg-white border-2 border-black border-t-0 max-h-48 overflow-y-auto">
                    {customers.map((c) => (
                      <button
                        key={c._id}
                        onClick={() => {
                          setSelectedCustomer(c);
                          setShowCustDrop(false);
                          setCustSearch("");
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#EFF5FF] text-sm border-b border-black/10 last:border-b-0"
                      >
                        <p className="font-semibold">{c.name}</p>
                        {c.gstin && (
                          <p className="text-xs text-muted-foreground">
                            {c.gstin}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Place of supply */}
            <div>
              <label className="block text-sm font-bold mb-1.5">
                Place of Supply
              </label>
              <select
                value={placeOfSupply}
                onChange={(e) => setPlaceOfSupply(e.target.value)}
                className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">
                Invoice Date
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1.5">
                Due Date{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
              />
            </div>
          </div>

          {/* GST type note */}
          <p className="text-xs text-muted-foreground border border-black/10 bg-[#EFF5FF] px-3 py-2">
            {isInterState
              ? "Inter-state supply detected — IGST will apply."
              : "Intra-state supply — CGST + SGST will apply."}
          </p>

          {/* Line items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-bold">Line Items</label>
              <button
                onClick={() => setLines((l) => [...l, emptyLine()])}
                className="text-xs border-2 border-black px-3 py-1 flex items-center gap-1 hover:bg-[#EFF5FF]"
              >
                <Plus className="w-3 h-3" /> Add Item
              </button>
            </div>
            <div className="border-2 border-black overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFF5FF] border-b-2 border-black">
                  <tr>
                    {[
                      "Description",
                      "HSN/SAC",
                      "Qty",
                      "Rate (₹)",
                      "Disc %",
                      "GST %",
                      "Total (₹)",
                      "",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-2 py-2 text-left font-bold text-black"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, i) => (
                    <tr key={i} className="border-b border-black/10">
                      <td className="px-2 py-1">
                        <input
                          value={line.description}
                          onChange={(e) =>
                            updateLine(i, { description: e.target.value })
                          }
                          placeholder="Item name"
                          className="border border-black/20 w-full px-2 py-1 min-w-[140px] focus:outline-none focus:border-[#024BAB]"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          value={line.hsnSac}
                          onChange={(e) =>
                            updateLine(i, { hsnSac: e.target.value })
                          }
                          placeholder="1234"
                          className="border border-black/20 w-20 px-2 py-1 focus:outline-none focus:border-[#024BAB]"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          value={line.quantity}
                          min={0.01}
                          onChange={(e) =>
                            updateLine(i, { quantity: +e.target.value })
                          }
                          className="border border-black/20 w-16 px-2 py-1 focus:outline-none focus:border-[#024BAB]"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          value={line.rate}
                          min={0}
                          onChange={(e) =>
                            updateLine(i, { rate: +e.target.value })
                          }
                          className="border border-black/20 w-24 px-2 py-1 focus:outline-none focus:border-[#024BAB]"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          value={line.discount}
                          min={0}
                          max={100}
                          onChange={(e) =>
                            updateLine(i, { discount: +e.target.value })
                          }
                          className="border border-black/20 w-14 px-2 py-1 focus:outline-none focus:border-[#024BAB]"
                        />
                      </td>
                      <td className="px-2 py-1">
                        <select
                          value={line.gstRate}
                          onChange={(e) =>
                            updateLine(i, { gstRate: +e.target.value })
                          }
                          className="border border-black/20 px-2 py-1 focus:outline-none focus:border-[#024BAB]"
                        >
                          {GST_RATES.map((r) => (
                            <option key={r} value={r}>
                              {r}%
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-1 font-semibold text-right">
                        {formatCurrency(line.total)}
                      </td>
                      <td className="px-2 py-1">
                        {lines.length > 1 && (
                          <button
                            onClick={() =>
                              setLines((l) => l.filter((_, j) => j !== i))
                            }
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals summary */}
          <div className="flex justify-end">
            <div className="border-2 border-black w-64 text-sm">
              {[
                ["Sub Total", formatCurrency(subTotal)],
                ...(totalCGST > 0 ? [["CGST", formatCurrency(totalCGST)]] : []),
                ...(totalSGST > 0 ? [["SGST", formatCurrency(totalSGST)]] : []),
                ...(totalIGST > 0 ? [["IGST", formatCurrency(totalIGST)]] : []),
                ...(roundOff !== 0
                  ? [["Round Off", formatCurrency(roundOff)]]
                  : []),
              ].map(([l, v]) => (
                <div
                  key={l}
                  className="flex justify-between px-3 py-1.5 border-b border-black/10"
                >
                  <span className="text-muted-foreground">{l}</span>
                  <span>{v}</span>
                </div>
              ))}
              <div className="flex justify-between px-3 py-2 bg-[#024BAB] text-white font-bold">
                <span>Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-bold mb-1.5">
              Notes{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Payment terms, delivery notes..."
              className="border-2 border-black w-full px-3 py-2 text-sm focus:outline-none focus:border-[#024BAB] resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 font-semibold border-2 border-red-400 px-3 py-2">
              {error}
            </p>
          )}

          {/* Footer actions */}
          <div className="flex justify-end gap-3 pt-2 border-t-2 border-black">
            <button
              onClick={onClose}
              className="border-2 border-black px-4 py-2 text-sm font-bold hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="border-2 border-black bg-[#024BAB] text-white px-5 py-2 text-sm font-bold disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create Invoice"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [showNewModal, setShowNewModal] = useState(false);
  const [pdfLoading, setPdfLoading] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const fetchInvoices = (p = 1) => {
    setLoading(true);
    gstAPI
      .invoices({ page: p, limit: 20 })
      .then((r) => {
        setInvoices(r.data.invoices);
        setTotal(r.data.total);
        setPages(r.data.pages);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const filtered = invoices.filter(
    (inv) =>
      !search ||
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerId?.name?.toLowerCase().includes(search.toLowerCase()),
  );

  const { tenant } = useAuth();

  const handlePrintA4 = async (inv: Invoice, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await gstAPI.invoice(inv._id);
      const html = buildInvoiceHTML(res.data, tenant as Record<string, unknown> | null);
      const w = window.open("", "_blank");
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        setTimeout(() => w.print(), 400);
      }
    } catch {
      alert("Could not load invoice for printing.");
    }
  };

  const handleDownloadPdf = async (inv: Invoice, e: React.MouseEvent) => {
    e.stopPropagation();
    setPdfLoading(inv._id);
    try {
      const res = await gstAPI.downloadPdf(inv._id);
      triggerDownload(res.data as Blob, `${inv.invoiceNumber}.pdf`);
    } catch {
      alert("PDF generation failed. Make sure the backend is running.");
    } finally {
      setPdfLoading(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await gstAPI.exportInvoices();
      triggerDownload(
        res.data as Blob,
        `invoices-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
    } catch {
      alert("Export failed.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppLayout title="Sales Invoices">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoices..."
              className="flex-1 text-sm outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold">{total} invoices</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              disabled={exporting}
              className="border-2 border-black bg-white px-3 py-2 text-sm flex items-center gap-1.5 font-semibold hover:bg-[#EFF5FF] disabled:opacity-60"
            >
              <FileSpreadsheet className="w-4 h-4 text-green-700" />
              {exporting ? "Exporting..." : "Export Excel"}
            </button>
            <button
              onClick={() => setShowNewModal(true)}
              className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm flex items-center gap-2 font-bold"
            >
              <Plus className="w-4 h-4" />
              New Invoice
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="border-2 border-black overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-[#EFF5FF]">
                  {[
                    "Invoice #",
                    "Customer",
                    "Date",
                    "Type",
                    "Amount",
                    "Status",
                    "Payment",
                    "",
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
                      {[...Array(8)].map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-gray-100 rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-muted-foreground"
                    >
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="font-semibold text-sm">No invoices found</p>
                      <button
                        onClick={() => setShowNewModal(true)}
                        className="mt-3 border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm font-bold"
                      >
                        Create First Invoice
                      </button>
                    </td>
                  </tr>
                ) : (
                  filtered.map((inv) => (
                    <tr
                      key={inv._id}
                      className="border-b border-black/10 hover:bg-[#EFF5FF] transition-colors"
                    >
                      <td className="px-4 py-3 font-bold text-[#024BAB]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-black">
                          {inv.customerId?.name || "—"}
                        </p>
                        {inv.customerId?.gstin && (
                          <p className="text-[10px] text-muted-foreground">
                            {inv.customerId.gstin}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-semibold bg-black/5 px-2 py-0.5 border border-black/20">
                          {inv.invoiceType.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-black">
                        {formatCurrency(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold border px-2 py-0.5 ${STATUS_STYLE[inv.status] || "bg-gray-100 border-gray-300"}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold border px-2 py-0.5 ${PAYMENT_STATUS_STYLE[inv.paymentStatus] || "bg-gray-100 border-gray-300"}`}
                        >
                          {inv.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => handlePrintA4(inv, e)}
                            title="Print NestHR-style A4 Tax Invoice"
                            className="border border-black/20 px-2 py-1 hover:bg-[#FA731C] hover:text-white hover:border-[#FA731C] transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => handleDownloadPdf(inv, e)}
                            disabled={pdfLoading === inv._id}
                            title="Download PDF"
                            className="border border-black/20 px-2 py-1 hover:bg-[#024BAB] hover:text-white hover:border-[#024BAB] transition-colors disabled:opacity-50"
                          >
                            {pdfLoading === inv._id ? (
                              <span className="text-xs">...</span>
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t-2 border-black">
              <span className="text-xs font-semibold text-muted-foreground">
                Page {page} of {pages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setPage((p) => p - 1);
                    fetchInvoices(page - 1);
                  }}
                  disabled={page === 1}
                  className="border-2 border-black bg-white px-2 py-1 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPage((p) => p + 1);
                    fetchInvoices(page + 1);
                  }}
                  disabled={page === pages}
                  className="border-2 border-black bg-white px-2 py-1 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showNewModal && (
        <NewInvoiceModal
          onClose={() => setShowNewModal(false)}
          onCreated={() => {
            setShowNewModal(false);
            fetchInvoices();
          }}
        />
      )}
    </AppLayout>
  );
}
