import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { khataAPI, posAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import { Wallet, CheckCircle2, Clock } from "lucide-react";

interface KhataCustomer {
  _id: string;
  name: string;
  mobile?: string;
  khataBalance: number;
  creditLimit?: number;
}
interface KhataTxn {
  _id: string;
  type: "DEBIT" | "CREDIT" | "ADJUSTMENT";
  amount: number;
  balanceAfter: number;
  mode: string;
  invoiceNumber?: string;
  notes?: string;
  date: string;
}
interface Shift {
  _id: string;
  openedAt: string;
  closedAt?: string;
  status: string;
  totalCashSales: number;
  totalUpiSales: number;
  totalKhataSales: number;
  expectedCash: number;
  actualCash: number;
  cashVariance: number;
  totalBills: number;
}

export default function PaymentsKhataPage() {
  const [summary, setSummary] = useState<{ totalReceivable: number; customers: KhataCustomer[] }>({
    totalReceivable: 0,
    customers: [],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ledger, setLedger] = useState<KhataTxn[]>([]);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("UPI");
  const [shifts, setShifts] = useState<Shift[]>([]);

  const load = async () => {
    const [kRes, sRes] = await Promise.all([khataAPI.summary(), posAPI.shifts()]);
    setSummary(kRes.data);
    setShifts(sRes.data.shifts || []);
  };

  useEffect(() => {
    load();
  }, []);

  const openLedger = async (id: string) => {
    setSelectedId(id);
    const r = await khataAPI.customerLedger(id);
    setLedger(r.data.transactions || []);
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !payAmount) return;
    await khataAPI.recordPayment(selectedId, {
      amount: Number(payAmount),
      mode: payMode,
    });
    setPayAmount("");
    await load();
    await openLedger(selectedId);
  };

  return (
    <AppLayout title="Payments, Khata & Shift Close">
      <div className="space-y-6">
        <div className="border-2 border-black p-4 bg-white flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase">Total Udhaar / Khata Receivable</p>
            <p className="text-2xl font-display font-bold text-[#024BAB]">
              {formatCurrency(summary.totalReceivable)}
            </p>
          </div>
          <Wallet className="w-8 h-8 text-[#FA731C]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Customer Khata Balances */}
          <div className="border-2 border-black bg-white p-4 space-y-3">
            <h3 className="font-display font-bold text-sm">Customer Khata Balances</h3>
            <div className="divide-y">
              {summary.customers.map((c) => (
                <button
                  key={c._id}
                  onClick={() => openLedger(c._id)}
                  className={`w-full py-2.5 px-2 flex items-center justify-between text-left hover:bg-gray-50 ${
                    selectedId === c._id ? "bg-[#EFF5FF]" : ""
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.mobile || "No mobile"}</div>
                  </div>
                  <div className="font-mono font-bold text-sm text-red-600">
                    {formatCurrency(c.khataBalance)}
                  </div>
                </button>
              ))}
              {summary.customers.length === 0 && (
                <p className="text-xs text-muted-foreground py-4">No pending khata balances.</p>
              )}
            </div>
          </div>

          {/* Selected Customer Ledger & Settle */}
          <div className="border-2 border-black bg-white p-4 space-y-4">
            <h3 className="font-display font-bold text-sm">Customer Khata Ledger</h3>
            {selectedId ? (
              <>
                <form onSubmit={handleSettle} className="flex gap-2">
                  <input
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="₹ Amount received"
                    className="border-2 border-black px-3 py-1.5 text-sm flex-1"
                    required
                  />
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="border-2 border-black px-2 py-1.5 text-sm bg-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank</option>
                  </select>
                  <button type="submit" className="border-2 border-black bg-green-600 text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Settle
                  </button>
                </form>

                <div className="divide-y max-h-64 overflow-y-auto">
                  {ledger.map((t) => (
                    <div key={t._id} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className={`font-bold ${t.type === "DEBIT" ? "text-red-600" : "text-green-700"}`}>
                          {t.type === "DEBIT" ? "Udhaar Given" : "Payment Received"}
                        </span>{" "}
                        • {t.mode} {t.invoiceNumber ? `(${t.invoiceNumber})` : ""}
                        <div className="text-muted-foreground">{new Date(t.date).toLocaleDateString("en-IN")}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold">₹{t.amount}</div>
                        <div className="text-[11px] text-muted-foreground">Bal: ₹{t.balanceAfter}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Select a customer on the left to view ledger & settle.</p>
            )}
          </div>
        </div>

        {/* Daily Cash / UPI Shift Reconciliation */}
        <div className="border-2 border-black bg-white p-4 space-y-3">
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Clock className="w-4 h-4" /> Daily Cash & UPI Shift Settlements
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 border-b border-black text-left">
                <tr>
                  <th className="p-2">Date</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Bills</th>
                  <th className="p-2">Cash Sales</th>
                  <th className="p-2">UPI Sales</th>
                  <th className="p-2">Khata</th>
                  <th className="p-2">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shifts.map((s) => (
                  <tr key={s._id}>
                    <td className="p-2">{new Date(s.openedAt).toLocaleDateString("en-IN")}</td>
                    <td className="p-2 font-bold">{s.status}</td>
                    <td className="p-2">{s.totalBills}</td>
                    <td className="p-2 font-mono">{formatCurrency(s.totalCashSales)}</td>
                    <td className="p-2 font-mono">{formatCurrency(s.totalUpiSales)}</td>
                    <td className="p-2 font-mono">{formatCurrency(s.totalKhataSales)}</td>
                    <td className={`p-2 font-mono font-bold ${s.cashVariance < 0 ? "text-red-600" : "text-green-700"}`}>
                      {formatCurrency(s.cashVariance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
