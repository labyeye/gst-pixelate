"use client";
import { useState } from "react";
import {
  Building2,
  Users,
  Receipt,
  Bell,
  Shield,
  CreditCard,
  Save,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn, INDIAN_STATES } from "@/lib/utils";
import { useAuthStore } from "@/lib/store";

const TABS = [
  { id: "company", label: "Company Profile", icon: Building2 },
  { id: "users", label: "Users & Roles", icon: Users },
  { id: "billing", label: "Billing & Plan", icon: CreditCard },
  { id: "invoice", label: "Invoice Settings", icon: Receipt },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

const ROLES = [
  {
    id: "COMPANY_OWNER",
    label: "Company Owner",
    desc: "Full access to everything",
  },
  { id: "ADMIN", label: "Admin", desc: "Manage users and all modules" },
  { id: "ACCOUNTANT", label: "Accountant", desc: "Accounting and GST" },
  { id: "SALES_MANAGER", label: "Sales Manager", desc: "Sales and CRM" },
  {
    id: "INVENTORY_MANAGER",
    label: "Inventory Manager",
    desc: "Inventory and warehouses",
  },
  {
    id: "BRANCH_MANAGER",
    label: "Branch Manager",
    desc: "Assigned branch only",
  },
  { id: "VIEWER", label: "Viewer", desc: "Read-only access" },
];

const mockUsers = [
  {
    id: "1",
    name: "Rajesh Kumar",
    email: "rajesh@acme.com",
    role: "COMPANY_OWNER",
    status: "ACTIVE",
  },
  {
    id: "2",
    name: "Anita Sharma",
    email: "anita@acme.com",
    role: "ACCOUNTANT",
    status: "ACTIVE",
  },
  {
    id: "3",
    name: "Vikram Singh",
    email: "vikram@acme.com",
    role: "SALES_MANAGER",
    status: "ACTIVE",
  },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("company");
  const { user } = useAuthStore();
  const [companyForm, setCompanyForm] = useState({
    companyName: "Acme Traders Pvt Ltd",
    gstin: "27AABCA1234F1Z1",
    mobile: "9876543210",
    email: "admin@acme.com",
    address: "123 Business Park",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    invoicePrefix: "INV",
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display font-black text-2xl">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your workspace configuration
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Side nav */}
        <div className="lg:w-56 shrink-0 nb-card divide-y-2 divide-black/10 h-fit">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 text-sm font-bold transition-colors text-left",
                  activeTab === tab.id
                    ? "bg-[#047857] text-white"
                    : "hover:bg-gray-50",
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-60" />
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 nb-card">
          {activeTab === "company" && (
            <div>
              <div className="px-6 py-4 border-b-2 border-black">
                <h2 className="font-display font-black text-base">
                  Company Profile
                </h2>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Company Name", key: "companyName" },
                  { label: "GSTIN", key: "gstin" },
                  { label: "Mobile", key: "mobile" },
                  { label: "Email", key: "email" },
                  { label: "Address", key: "address" },
                  { label: "City", key: "city" },
                  { label: "Pincode", key: "pincode" },
                  { label: "Invoice Prefix", key: "invoicePrefix" },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                      {f.label}
                    </label>
                    <input
                      value={(companyForm as any)[f.key]}
                      onChange={(e) =>
                        setCompanyForm((p) => ({
                          ...p,
                          [f.key]: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                    State
                  </label>
                  <select
                    value={companyForm.state}
                    onChange={(e) =>
                      setCompanyForm((p) => ({ ...p, state: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857] bg-white"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2 pt-2">
                  <button
                    onClick={() => toast.success("Settings saved!")}
                    className="nb-btn bg-[#047857] text-white px-6 py-2.5 font-black text-sm flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "users" && (
            <div>
              <div className="px-6 py-4 border-b-2 border-black flex items-center justify-between">
                <h2 className="font-display font-black text-base">
                  Users & Roles
                </h2>
                <button className="nb-btn bg-[#047857] text-white px-3 py-1.5 text-xs font-black">
                  + Invite User
                </button>
              </div>
              <div className="divide-y divide-black/10">
                {mockUsers.map((u) => (
                  <div key={u.id} className="flex items-center gap-4 px-6 py-4">
                    <div className="w-9 h-9 bg-[#047857] border-2 border-black flex items-center justify-center text-white font-black text-sm shrink-0">
                      {u.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <select
                      defaultValue={u.role}
                      className="px-2 py-1.5 border-2 border-black text-xs font-bold bg-white focus:outline-none"
                    >
                      {ROLES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <span className="nb-badge nb-tag-green text-xs">
                      {u.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="px-6 py-4 border-t-2 border-black">
                <h3 className="font-display font-black text-sm mb-3">
                  Role Permissions
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {ROLES.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-3 p-3 border-2 border-black nb-shadow-sm bg-gray-50"
                    >
                      <div className="w-3 h-3 bg-[#047857] border border-black" />
                      <div>
                        <p className="text-sm font-black">{r.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "billing" && (
            <div className="p-6">
              <div className="border-2 border-[#047857] bg-[#F0FDF4] p-4 nb-shadow mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display font-black text-lg">
                      Growth Plan
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ₹2,499/month · Renews July 1, 2026
                    </p>
                  </div>
                  <span className="nb-badge nb-tag-green">ACTIVE</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {["STARTER", "GROWTH", "ENTERPRISE"].map((plan) => (
                  <button
                    key={plan}
                    className={cn(
                      "border-2 border-black p-4 nb-shadow-sm text-left hover:nb-shadow hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all",
                      plan === "GROWTH" && "border-[#047857] bg-[#F0FDF4]",
                    )}
                  >
                    <p className="font-display font-black">{plan}</p>
                    {plan === "GROWTH" && (
                      <p className="text-xs nb-tag-green nb-badge mt-1">
                        Current
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(activeTab === "invoice" ||
            activeTab === "notifications" ||
            activeTab === "security") && (
            <div className="p-8 text-center text-muted-foreground">
              <Shield className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="font-bold text-sm capitalize">
                {activeTab} settings
              </p>
              <p className="text-xs mt-1">Configuration options coming soon.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
