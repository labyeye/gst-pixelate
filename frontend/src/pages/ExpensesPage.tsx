import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { expensesAPI } from "@/services/api";
import { formatCurrency } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

interface Expense {
  _id: string;
  category: string;
  description: string;
  amount: number;
  paymentMode: string;
  expenseDate: string;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState("Raw Material");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("CASH");

  const load = async () => {
    const r = await expensesAPI.list();
    setExpenses(r.data.expenses || []);
    setTotal(r.data.total || 0);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount) return;
    await expensesAPI.create({
      category,
      description,
      amount: Number(amount),
      paymentMode,
    });
    setDescription("");
    setAmount("");
    load();
  };

  return (
    <AppLayout title="Expenses">
      <div className="space-y-5">
        <form onSubmit={handleAdd} className="border-2 border-black p-4 bg-white grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="border-2 border-black w-full px-2.5 py-2 text-sm bg-white"
            >
              <option>Raw Material</option>
              <option>Milk / Tea / Ingredients</option>
              <option>Rent</option>
              <option>Electricity & Utilities</option>
              <option>Staff Wages</option>
              <option>Packaging</option>
              <option>Miscellaneous</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 10L Milk + Sugar"
              className="border-2 border-black w-full px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Amount & Mode</label>
            <div className="flex gap-1">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="₹"
                className="border-2 border-black w-full px-2.5 py-2 text-sm"
                required
              />
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="border-2 border-black px-2 py-2 text-xs bg-white"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK">Bank</option>
              </select>
            </div>
          </div>
          <button type="submit" className="border-2 border-black bg-[#024BAB] text-white py-2 px-4 text-sm font-bold flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        </form>

        <div className="border-2 border-black bg-white">
          <div className="p-3 border-b-2 border-black flex justify-between items-center bg-gray-50">
            <span className="font-display font-bold text-sm">Recent Expenses</span>
            <span className="font-mono font-bold text-sm">Total: {formatCurrency(total)}</span>
          </div>
          <div className="divide-y">
            {expenses.map((ex) => (
              <div key={ex._id} className="p-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-bold">{ex.description}</div>
                  <div className="text-xs text-muted-foreground">
                    {ex.category} • {ex.paymentMode} • {new Date(ex.expenseDate).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold">{formatCurrency(ex.amount)}</span>
                  <button
                    onClick={() => expensesAPI.remove(ex._id).then(load)}
                    className="text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="p-6 text-center text-xs text-muted-foreground">No expenses recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
