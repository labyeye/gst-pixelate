import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { salesAPI } from "@/services/api";
import { Search, Users, Plus, X } from "lucide-react";
import { toast } from "sonner";

interface Customer {
  _id: string;
  name: string;
  gstin?: string;
  state?: string;
  email?: string;
  mobile?: string;
  address?: string;
  creditLimit?: number;
  creditDays?: number;
  isActive: boolean;
}

const STATES = [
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

const emptyForm = {
  name: "",
  gstin: "",
  mobile: "",
  email: "",
  address: "",
  state: "",
  creditLimit: "",
  creditDays: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchCustomers = (q = "") => {
    setLoading(true);
    salesAPI
      .listCustomers(q)
      .then((r) => setCustomers(r.data.customers ?? r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCustomers(search);
  }, [search]);

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("Customer name is required");
    setSaving(true);
    try {
      await salesAPI.createCustomer({
        ...form,
        creditLimit: form.creditLimit ? Number(form.creditLimit) : undefined,
        creditDays: form.creditDays ? Number(form.creditDays) : undefined,
      });
      toast.success("Customer added");
      setShowModal(false);
      setForm(emptyForm);
      fetchCustomers(search);
    } catch (e: unknown) {
      toast.error(
        (e as { message?: string })?.message || "Failed to add customer",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Customers">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 border-2 border-black bg-white px-3 py-2 w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or GSTIN..."
              className="flex-1 text-sm outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold">{customers.length} customers</span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm flex items-center gap-2 font-bold"
          >
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        </div>

        {/* Table */}
        <div className="border-2 border-black overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#024BAB] text-white">
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">#</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Customer Name</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">GSTIN</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">State</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Mobile</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Email</th>
                  <th className="px-4 py-2.5 text-right text-xs font-bold uppercase tracking-wider">Credit Limit</th>
                  <th className="px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider">Credit Days</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i} className="animate-pulse border-b border-black/10">
                      {[...Array(9)].map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-3 bg-gray-100 rounded w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center">
                      <Users className="w-10 h-10 mx-auto mb-3 text-[#024BAB]/40" />
                      <p className="font-display font-bold text-base">No customers yet</p>
                      <p className="text-sm text-muted-foreground mt-1">Add your first customer to start creating invoices.</p>
                      <button
                        onClick={() => setShowModal(true)}
                        className="mt-4 border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm font-bold"
                      >
                        Add First Customer
                      </button>
                    </td>
                  </tr>
                ) : (
                  customers.map((c, i) => (
                    <tr key={c._id} className="border-b border-black/10 hover:bg-[#EFF5FF]">
                      <td className="px-4 py-3 text-xs text-muted-foreground font-semibold">{i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 bg-[#024BAB] border-2 border-black text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {c.name[0]?.toUpperCase()}
                          </div>
                          <span className="font-bold text-sm text-black">{c.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.gstin || "—"}</td>
                      <td className="px-4 py-3 text-xs">{c.state || "—"}</td>
                      <td className="px-4 py-3 text-xs">{c.mobile || "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{c.email || "—"}</td>
                      <td className="px-4 py-3 text-xs text-right font-semibold">
                        {c.creditLimit ? `₹${c.creditLimit.toLocaleString("en-IN")}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-center">{c.creditDays ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 border ${c.isActive ? "border-green-300 bg-green-50 text-green-700" : "border-gray-300 bg-gray-100 text-gray-500"}`}>
                          {c.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 border-black bg-white w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b-2 border-black bg-[#024BAB]">
              <h2 className="font-display font-bold text-base text-white">
                Add Customer
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-white hover:bg-white/20 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {[
                {
                  key: "name",
                  label: "Customer Name *",
                  placeholder: "Raj Enterprises",
                },
                {
                  key: "gstin",
                  label: "GSTIN",
                  placeholder: "27AABCA1234F1Z1",
                },
                { key: "mobile", label: "Mobile", placeholder: "9876543210" },
                {
                  key: "email",
                  label: "Email",
                  placeholder: "raj@example.com",
                },
                {
                  key: "address",
                  label: "Address",
                  placeholder: "Street, City",
                },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    {label}
                  </label>
                  <input
                    value={form[key as keyof typeof emptyForm]}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [key]: e.target.value }))
                    }
                    placeholder={placeholder}
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  State
                </label>
                <select
                  value={form.state}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, state: e.target.value }))
                  }
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] bg-white"
                >
                  <option value="">Select state</option>
                  {STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Credit Limit (₹)
                  </label>
                  <input
                    type="number"
                    value={form.creditLimit}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, creditLimit: e.target.value }))
                    }
                    placeholder="50000"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                    Credit Days
                  </label>
                  <input
                    type="number"
                    value={form.creditDays}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, creditDays: e.target.value }))
                    }
                    placeholder="30"
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button
                onClick={() => setShowModal(false)}
                className="border-2 border-black bg-white px-4 py-2 text-sm flex-1 font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 font-bold disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
