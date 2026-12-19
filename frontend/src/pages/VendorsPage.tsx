import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { purchaseAPI } from "@/services/api";
import { Search, Receipt, Plus, X } from "lucide-react";
import { toast } from "sonner";

interface Vendor {
  _id: string;
  name: string;
  gstin?: string;
  state?: string;
  email?: string;
  mobile?: string;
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
  "Jammu and Kashmir",
  "Ladakh",
];

const emptyForm = {
  name: "",
  gstin: "",
  mobile: "",
  email: "",
  state: "",
  address: "",
};

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchVendors = (q = "") => {
    setLoading(true);
    purchaseAPI
      .vendors(q)
      .then((r: any) => setVendors(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchVendors(search);
  }, [search]);

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("Vendor name is required");
    setSaving(true);
    try {
      await purchaseAPI.createVendor(form);
      toast.success("Vendor added");
      setShowModal(false);
      setForm(emptyForm);
      fetchVendors(search);
    } catch (e: any) {
      toast.error(e?.message || "Failed to add vendor");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Vendors">
      <div className="space-y-4">
        {/* Toolbar */}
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
            <span className="font-semibold">{vendors.length} vendors</span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        </div>

        {/* Table */}
        <div className="border-2 border-black overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#FA731C] text-white">
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">#</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Vendor Name</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">GSTIN</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">State</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Mobile</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Email</th>
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i} className="animate-pulse border-b border-black/10">
                      {[...Array(7)].map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-3 bg-gray-100 rounded w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : vendors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <Receipt className="w-10 h-10 mx-auto mb-3 text-[#FA731C]/40" />
                      <p className="font-display font-bold text-base">No vendors found</p>
                      <p className="text-sm text-muted-foreground mt-1">Add your first vendor to start recording purchase bills.</p>
                    </td>
                  </tr>
                ) : (
                  vendors.map((v, i) => (
                    <tr key={v._id} className="border-b border-black/10 hover:bg-orange-50">
                      <td className="px-4 py-3 text-xs text-muted-foreground font-semibold">{i + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 bg-[#FA731C] border-2 border-black text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {v.name[0]?.toUpperCase()}
                          </div>
                          <span className="font-bold text-sm text-black">{v.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{v.gstin || "—"}</td>
                      <td className="px-4 py-3 text-xs">{v.state || "—"}</td>
                      <td className="px-4 py-3 text-xs">{v.mobile || "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{v.email || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 border ${v.isActive ? "border-green-300 bg-green-50 text-green-700" : "border-gray-300 bg-gray-100 text-gray-500"}`}>
                          {v.isActive ? "Active" : "Inactive"}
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

      {/* Add Vendor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 bg-white w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b-2 border-black">
              <h2 className="font-display font-bold text-base">Add Vendor</h2>
              <button
                onClick={() => setShowModal(false)}
                className="border-2 bg-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {[
                {
                  key: "name",
                  label: "Vendor Name *",
                  placeholder: "ABC Supplies Pvt Ltd",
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
                  placeholder: "vendor@example.com",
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
                    value={form[key as keyof typeof form]}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [key]: e.target.value }))
                    }
                    placeholder={placeholder}
                    className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] bg-white"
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
                className="border-2 bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Vendor"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
