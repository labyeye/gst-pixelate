import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { posAPI, salesAPI, gstAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import {
  Zap,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Printer,
  CheckCircle2,
  Clock,
  Share2,
} from "lucide-react";

interface Addon {
  name: string;
  price: number;
}
interface Product {
  _id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  gstRate: number;
  unit: string;
  isQuickTap?: boolean;
  canMakeUnits?: number | null;
  addons?: Addon[];
}
interface CartItem {
  productId?: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
  gstRate: number;
  modifiers: Addon[];
}
interface Customer {
  _id: string;
  name: string;
  mobile?: string;
  khataBalance?: number;
}

export default function POSPage() {
  const { tenant } = useAuth();
  const isNonGst = ["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(
    tenant?.gstType || "REGULAR",
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [orderMode, setOrderMode] = useState<"COUNTER" | "DINE_IN" | "PARCEL" | "AGGREGATOR">("COUNTER");
  const [tableNumber, setTableNumber] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "CARD" | "KHATA">("CASH");
  const [checkingOut, setCheckingOut] = useState(false);

  const [customName, setCustomName] = useState("");
  const [customRate, setCustomRate] = useState("");

  const [shift, setShift] = useState<{ _id: string; openingCash: number; lastTokenNumber: number } | null>(null);
  const [lastReceipt, setLastReceipt] = useState<{
    invoice: { _id: string; invoiceNumber: string; totalAmount: number; tokenNumber?: number };
    upiQrString?: string;
  } | null>(null);

  const loadData = async () => {
    const [pRes, cRes, sRes] = await Promise.all([
      posAPI.quickItems(search || undefined),
      salesAPI.listCustomers(),
      posAPI.currentShift(),
    ]);
    setProducts(pRes.data.products || []);
    setCustomers(cRes.data.customers || []);
    setShift(sRes.data.shift || null);
  };

  useEffect(() => {
    loadData();
  }, []);

  const addToCart = (p: Product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p._id && i.modifiers.length === 0);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          productId: p._id,
          description: p.name,
          quantity: 1,
          unit: p.unit || "NOS",
          rate: p.sellingPrice,
          gstRate: isNonGst ? 0 : p.gstRate || 0,
          modifiers: [],
        },
      ];
    });
  };

  const addCustomItem = () => {
    const r = Number(customRate);
    if (!customName.trim() || !r) return;
    setCart((prev) => [
      ...prev,
      {
        description: customName.trim(),
        quantity: 1,
        unit: "NOS",
        rate: r,
        gstRate: 0,
        modifiers: [],
      },
    ]);
    setCustomName("");
    setCustomRate("");
  };

  const toggleModifier = (idx: number, addon: Addon) => {
    setCart((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const exists = item.modifiers.some((m) => m.name === addon.name);
        return {
          ...item,
          modifiers: exists
            ? item.modifiers.filter((m) => m.name !== addon.name)
            : [...item.modifiers, addon],
        };
      }),
    );
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, i) => (i === idx ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    );
  };

  const cartTotal = cart.reduce((s, item) => {
    const modSum = item.modifiers.reduce((m, a) => m + a.price, 0);
    const sub = item.quantity * (item.rate + modSum);
    const tax = isNonGst ? 0 : sub * (item.gstRate / 100);
    return s + sub + tax;
  }, 0);

  const handleCheckout = async () => {
    if (!cart.length) return;
    if (paymentMode === "KHATA" && !customerId) {
      alert("Please select a customer for Khata / Udhaar billing");
      return;
    }
    setCheckingOut(true);
    try {
      const res = await posAPI.checkout({
        items: cart,
        customerId: customerId || undefined,
        paymentMode,
        orderMode,
        tableNumber: orderMode === "DINE_IN" ? tableNumber : undefined,
      });
      setLastReceipt(res.data);
      setCart([]);
      loadData();
    } catch (err: unknown) {
      alert((err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCloseShift = async () => {
    const actual = prompt("Enter actual cash in drawer (₹):");
    if (actual === null) return;
    const res = await posAPI.closeShift(Number(actual) || 0, "POS Shift Close");
    const s = res.data.shift;
    alert(
      `Shift Closed!\nCash Sales: ₹${s.totalCashSales}\nUPI Sales: ₹${s.totalUpiSales}\nKhata: ₹${s.totalKhataSales}\nExpected Cash: ₹${s.expectedCash}\nActual Cash: ₹${s.actualCash}\nVariance: ₹${s.cashVariance}`,
    );
    loadData();
  };

  const handlePrintThermal = async (invoiceId: string) => {
    const r = await gstAPI.getThermalReceipt(invoiceId);
    const d = r.data;
    const is58mm = d.template === "THERMAL_58MM";
    const widthPx = is58mm ? "205px" : "290px";
    const dt = new Date(d.date || Date.now());
    const dateStr = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const timeStr = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    const payModeStr = d.paymentModes?.length
      ? d.paymentModes.join(", ")
      : d.paymentStatus === "PENDING"
        ? "KHATA / UDHAAR"
        : "CASH";

    const win = window.open("", "_blank", "width=380,height=680");
    if (!win) return;
    win.document.write(`
      <html><head><title>${d.invoiceNumber}</title>
      <style>
        @page { margin: 2mm; }
        body { font-family: 'Courier New', monospace; font-size: ${is58mm ? "11px" : "12px"}; width: ${widthPx}; margin: 6px auto; color: #000; }
        hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
        .row { display: flex; justify-content: space-between; gap: 6px; margin: 2px 0; }
        .sub { font-size: 10px; color: #333; padding-left: 8px; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
      </style>
      </head><body>
      <div class="center">
        <div class="bold" style="font-size:15px;">${d.business.name}</div>
        ${d.business.location ? `<div>${d.business.location}</div>` : ""}
        ${d.business.mobile ? `<div>Ph: ${d.business.mobile}</div>` : ""}
        ${d.business.gstin ? `<div>GSTIN: ${d.business.gstin}</div>` : ""}
        <div class="bold" style="margin-top:4px;border:1px solid #000;display:inline-block;padding:1px 8px;">${d.documentTitle}</div>
      </div>
      <hr/>
      <div class="row"><span>Bill: <b>${d.invoiceNumber}</b></span><span>${d.tokenNumber ? `Token: <b>#${d.tokenNumber}</b>` : ""}</span></div>
      <div class="row"><span>Date: ${dateStr}</span><span>Time: ${timeStr}</span></div>
      <div class="row"><span>Mode: ${String(d.orderMode || "COUNTER").replace("_", " ")}${d.tableNumber ? ` (${d.tableNumber})` : ""}</span><span>By: ${d.cashier || "Staff"}</span></div>
      <div>Customer: ${d.customer}${d.customerMobile ? ` (${d.customerMobile})` : ""}</div>
      <hr/>
      <div class="row bold"><span>Item</span><span>Amt</span></div>
      ${d.items
        .map(
          (i: { name: string; qty: number; rate: number; modifiers?: { name: string; price: number }[]; total: number }) =>
            `<div class="row"><span>${i.name} (${i.qty} x ₹${i.rate})</span><span>₹${i.total}</span></div>` +
            (i.modifiers?.length
              ? `<div class="sub">+ ${i.modifiers.map((m) => `${m.name} ₹${m.price}`).join(", ")}</div>`
              : ""),
        )
        .join("")}
      <hr/>
      <div class="row"><span>Subtotal</span><span>₹${d.subTotal}</span></div>
      ${d.discountAmount > 0 ? `<div class="row"><span>Discount</span><span>-₹${d.discountAmount}</span></div>` : ""}
      ${!d.isNonGst && d.cgstAmount > 0 ? `<div class="row"><span>CGST</span><span>₹${d.cgstAmount}</span></div>` : ""}
      ${!d.isNonGst && d.sgstAmount > 0 ? `<div class="row"><span>SGST</span><span>₹${d.sgstAmount}</span></div>` : ""}
      ${!d.isNonGst && d.igstAmount > 0 ? `<div class="row"><span>IGST</span><span>₹${d.igstAmount}</span></div>` : ""}
      ${d.roundOff ? `<div class="row"><span>Round Off</span><span>₹${d.roundOff}</span></div>` : ""}
      <div class="row bold" style="font-size:14px;border-top:1px solid #000;padding-top:4px;margin-top:4px;"><span>GRAND TOTAL</span><span>₹${d.totalAmount}</span></div>
      <div class="row"><span>Payment: ${payModeStr}</span><span>${d.paymentStatus}</span></div>
      <hr/>
      <div class="center">
        ${d.business.upiId ? `<div>UPI ID: <b>${d.business.upiId}</b></div>` : ""}
        <div style="margin-top:4px;">Thank you! Visit again</div>
        <div style="font-size:10px;">Powered by NestGST</div>
      </div>
      <script>window.print();</script>
      </body></html>
    `);
  };

  const QUICK_ADDONS: Addon[] = [
    { name: "Extra Ginger", price: 5 },
    { name: "Kulhad", price: 5 },
    { name: "Parcel Box", price: 10 },
    { name: "Extra Cheese", price: 20 },
  ];

  return (
    <AppLayout title="Fast POS">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: 1-Tap Item Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="border-2 border-black p-3 bg-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#FA731C]" />
              <span className="text-xs font-bold uppercase">
                {tenant?.gstType || "NON_GST"} • {tenant?.industryProfile || "MICRO_RETAIL"}
              </span>
              {shift && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 font-bold">
                  Shift Open • Next Token #{(shift.lastTokenNumber || 0) + 1}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {!shift ? (
                <button
                  onClick={() => posAPI.openShift(0).then(loadData)}
                  className="border-2 border-black px-3 py-1 text-xs font-bold bg-green-50"
                >
                  Open Shift
                </button>
              ) : (
                <button
                  onClick={handleCloseShift}
                  className="border-2 border-black px-3 py-1 text-xs font-bold bg-amber-50 flex items-center gap-1"
                >
                  <Clock className="w-3 h-3" /> Close Shift
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadData()}
              placeholder="Search item, SKU, or scan barcode..."
              className="border-2 border-black flex-1 px-3 py-2 text-sm"
            />
            <button onClick={loadData} className="border-2 border-black px-4 py-2 text-sm font-bold bg-[#024BAB] text-white">
              Search
            </button>
          </div>

          {/* Quick Custom Item & 1-Tap Amount Buttons (Ultra-simple mode) */}
          <div className="border-2 border-black p-3 bg-amber-50 space-y-2">
            <div className="text-xs font-bold uppercase text-black">
              1-Tap Quick Bill (Bina Type Kiye / No Typing Needed)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[10, 15, 20, 30, 50, 100, 200, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() =>
                    setCart((prev) => [
                      ...prev,
                      {
                        description: `Counter Sale ₹${amt}`,
                        quantity: 1,
                        unit: "NOS",
                        rate: amt,
                        gstRate: 0,
                        modifiers: [],
                      },
                    ])
                  }
                  className="border-2 border-black bg-white px-3 py-1.5 text-sm font-extrabold hover:bg-[#FA731C] hover:text-white transition-colors"
                >
                  +₹{amt}
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-center pt-1">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Item name (optional, e.g. Chai)"
                className="border border-black px-2.5 py-1.5 text-xs flex-1 bg-white"
              />
              <input
                type="number"
                value={customRate}
                onChange={(e) => setCustomRate(e.target.value)}
                placeholder="₹ Amount"
                className="border border-black px-2.5 py-1.5 text-xs w-24 bg-white"
              />
              <button
                onClick={addCustomItem}
                className="border-2 border-black px-3 py-1.5 text-xs font-bold bg-white hover:bg-gray-100"
              >
                + Add
              </button>
            </div>
          </div>

          {/* 1-Tap Product Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {products.map((p) => (
              <button
                key={p._id}
                onClick={() => addToCart(p)}
                className="border-2 border-black p-3 text-left bg-white hover:bg-[#EFF5FF] transition-colors flex flex-col justify-between min-h-[84px]"
              >
                <div className="font-bold text-sm leading-tight">{p.name}</div>
                <div className="flex items-center justify-between mt-2">
                  <span className="font-mono font-bold text-[#024BAB]">₹{p.sellingPrice}</span>
                  {p.canMakeUnits !== undefined && p.canMakeUnits !== null ? (
                    <span className={`text-[10px] px-1.5 py-0.5 font-semibold ${p.canMakeUnits <= 10 ? "bg-red-100 text-red-700" : "bg-green-100 text-green-800"}`}>
                      ~{p.canMakeUnits} left
                    </span>
                  ) : (
                    !isNonGst && p.gstRate > 0 && (
                      <span className="text-[10px] bg-gray-100 px-1.5 py-0.5 font-semibold">
                        +{p.gstRate}% GST
                      </span>
                    )
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Cart & Checkout */}
        <div className="lg:col-span-5 border-2 border-black p-4 bg-white flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex gap-1.5">
              {(["COUNTER", "DINE_IN", "PARCEL", "AGGREGATOR"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setOrderMode(m)}
                  className={`flex-1 border border-black py-1.5 text-[11px] font-bold ${
                    orderMode === m ? "bg-black text-white" : "bg-white"
                  }`}
                >
                  {m.replace("_", " ")}
                </button>
              ))}
            </div>

            {orderMode === "DINE_IN" && (
              <input
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Table No. (e.g. T-4)"
                className="border-2 border-black w-full px-3 py-1.5 text-xs"
              />
            )}

            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="border-2 border-black w-full px-3 py-2 text-xs font-semibold bg-white"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.khataBalance ? `(Khata: ₹${c.khataBalance})` : ""}
                </option>
              ))}
            </select>

            <div className="divide-y border-t border-b max-h-64 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  Tap items on the left to add to bill
                </p>
              ) : (
                cart.map((item, idx) => (
                  <div key={idx} className="py-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold flex-1">{item.description}</div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQty(idx, -1)} className="border border-black p-1">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                        <button onClick={() => updateQty(idx, 1)} className="border border-black p-1">
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => setCart((p) => p.filter((_, i) => i !== idx))}
                          className="p-1 text-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-xs font-mono font-bold w-16 text-right">
                        ₹{(item.quantity * (item.rate + item.modifiers.reduce((s, m) => s + m.price, 0))).toFixed(0)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_ADDONS.map((addon) => {
                        const active = item.modifiers.some((m) => m.name === addon.name);
                        return (
                          <button
                            key={addon.name}
                            onClick={() => toggleModifier(idx, addon)}
                            className={`text-[10px] px-1.5 py-0.5 border ${
                              active ? "bg-[#FA731C] text-white border-[#FA731C]" : "bg-gray-50 border-gray-300"
                            }`}
                          >
                            +{addon.name} ₹{addon.price}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-lg font-display font-bold">
              <span>Total</span>
              <span>{formatCurrency(Math.round(cartTotal))}</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(["CASH", "UPI", "CARD", "KHATA"] as const).map((pm) => (
                <button
                  key={pm}
                  onClick={() => setPaymentMode(pm)}
                  className={`border-2 border-black py-2 text-xs font-bold ${
                    paymentMode === pm ? "bg-[#024BAB] text-white" : "bg-white"
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>

            <button
              onClick={handleCheckout}
              disabled={checkingOut || !cart.length}
              className="w-full border-2 border-black bg-[#FA731C] text-white py-3 font-bold text-sm disabled:opacity-50"
            >
              {checkingOut ? "Processing..." : `Complete ${paymentMode} Bill →`}
            </button>

            {lastReceipt && (
              <div className="border-2 border-green-600 bg-green-50 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between font-bold text-green-800">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    {lastReceipt.invoice.invoiceNumber}
                    {lastReceipt.tokenNumber ? ` • Token #${lastReceipt.tokenNumber}` : ""}
                  </span>
                  <span>₹{lastReceipt.invoice.totalAmount}</span>
                </div>
                {lastReceipt.upiQrString && (
                  <div className="flex items-center gap-2 text-[11px] bg-white p-1.5 border border-green-300">
                    <QrCode className="w-4 h-4 shrink-0" />
                    <span className="truncate">{lastReceipt.upiQrString}</span>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePrintThermal(lastReceipt.invoice._id)}
                    className="flex-1 border border-black bg-white py-1.5 font-bold flex items-center justify-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> 80mm Print
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Receipt ${lastReceipt.invoice.invoiceNumber} for ₹${lastReceipt.invoice.totalAmount} from ${tenant?.companyName || "Shop"}. Thank you!`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 border border-black bg-white py-1.5 font-bold flex items-center justify-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
