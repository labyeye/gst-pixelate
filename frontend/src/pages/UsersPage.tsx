import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { usersAPI } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Users, Plus, X, Mail, Shield, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface TeamUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  lastLogin?: string;
  createdAt: string;
}

const ROLES = [
  { value: "ADMIN", label: "Admin", desc: "Full access except owner settings" },
  { value: "ACCOUNTANT", label: "Accountant", desc: "Invoices, GST, Reports" },
  { value: "SALES_MANAGER", label: "Sales Manager", desc: "Invoices, customers" },
  { value: "INVENTORY_MANAGER", label: "Inventory Manager", desc: "Products, stock" },
  { value: "BRANCH_MANAGER", label: "Branch Manager", desc: "Branch operations" },
  { value: "VIEWER", label: "Viewer", desc: "Read-only access" },
];

const ROLE_PILL: Record<string, string> = {
  COMPANY_OWNER: "bg-purple-100 text-purple-700 border-purple-300",
  ADMIN: "bg-[#024BAB]/10 text-[#024BAB] border-[#024BAB]/30",
  ACCOUNTANT: "bg-green-50 text-green-700 border-green-300",
  SALES_MANAGER: "bg-orange-50 text-orange-700 border-orange-300",
  INVENTORY_MANAGER: "bg-yellow-50 text-yellow-700 border-yellow-300",
  BRANCH_MANAGER: "bg-teal-50 text-teal-700 border-teal-300",
  VIEWER: "bg-gray-100 text-gray-600 border-gray-300",
};

const STATUS_PILL: Record<string, string> = {
  ACTIVE: "bg-green-50 text-green-700 border-green-300",
  INVITED: "bg-blue-50 text-blue-700 border-blue-300",
  SUSPENDED: "bg-red-50 text-red-600 border-red-300",
};

const emptyForm = { name: "", email: "", role: "ACCOUNTANT" };

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [editUser, setEditUser] = useState<TeamUser | null>(null);
  const [editRole, setEditRole] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const isOwnerOrAdmin = ["COMPANY_OWNER", "ADMIN"].includes(currentUser?.role || "");

  const fetch = () => {
    setLoading(true);
    usersAPI.list()
      .then((r: any) => setUsers(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const handleInvite = async () => {
    if (!form.name.trim() || !form.email.trim())
      return toast.error("Name and email are required");
    if (!/\S+@\S+\.\S+/.test(form.email))
      return toast.error("Enter a valid email address");
    setSaving(true);
    try {
      await usersAPI.invite(form);
      toast.success(`Invite sent to ${form.email}`);
      setShowInvite(false);
      setForm(emptyForm);
      fetch();
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to send invite";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleUpdate = async (u: TeamUser) => {
    setUpdatingId(u._id);
    try {
      await usersAPI.update(u._id, { role: editRole });
      toast.success("Role updated");
      setEditUser(null);
      fetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update role");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeactivate = async (u: TeamUser) => {
    if (!confirm(`Deactivate ${u.name}? They will lose access immediately.`)) return;
    setUpdatingId(u._id);
    try {
      await usersAPI.deactivate(u._id);
      toast.success(`${u.name} deactivated`);
      fetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to deactivate");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReactivate = async (u: TeamUser) => {
    setUpdatingId(u._id);
    try {
      await usersAPI.update(u._id, { status: "ACTIVE" });
      toast.success(`${u.name} reactivated`);
      fetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to reactivate");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppLayout title="Team & Users">
      <div className="space-y-4 max-w-4xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{users.length} team member{users.length !== 1 ? "s" : ""}</p>
          </div>
          {isOwnerOrAdmin && (
            <button
              onClick={() => setShowInvite(true)}
              className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm flex items-center gap-2 font-bold hover:opacity-90"
            >
              <Plus className="w-4 h-4" /> Invite Member
            </button>
          )}
        </div>

        {/* Users table */}
        <div className="border-2 border-black overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#024BAB] text-white">
                <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Member</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Role</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Last Login</th>
                {isOwnerOrAdmin && (
                  <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i} className="animate-pulse border-b border-black/10">
                    {[...Array(isOwnerOrAdmin ? 5 : 4)].map((__, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-3 bg-gray-100 rounded w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={isOwnerOrAdmin ? 5 : 4} className="px-4 py-12 text-center">
                    <Users className="w-10 h-10 mx-auto mb-3 text-[#024BAB]/30" />
                    <p className="font-bold text-base">No team members yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Invite your accountant or team to get started.</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isMe = u._id === currentUser?.id;
                  const isEditing = editUser?._id === u._id;
                  return (
                    <tr key={u._id} className="border-b border-black/10 hover:bg-[#EFF5FF]">
                      {/* Member */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-[#024BAB] border-2 border-black text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {u.name[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-black">
                              {u.name} {isMe && <span className="text-[10px] font-normal text-muted-foreground">(you)</span>}
                            </p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-4 py-3">
                        {isEditing && isOwnerOrAdmin ? (
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            className="border-2 border-black px-2 py-1 text-xs outline-none focus:border-[#024BAB] bg-white"
                          >
                            {ROLES.map((r) => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                        ) : (
                          <span className={`text-xs font-semibold px-2 py-0.5 border ${ROLE_PILL[u.role] || "bg-gray-100 text-gray-600 border-gray-300"}`}>
                            {u.role.replace(/_/g, " ")}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 border ${STATUS_PILL[u.status] || "bg-gray-100 text-gray-600 border-gray-300"}`}>
                          {u.status}
                        </span>
                      </td>

                      {/* Last Login */}
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Never"}
                      </td>

                      {/* Actions */}
                      {isOwnerOrAdmin && (
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleRoleUpdate(u)}
                                disabled={updatingId === u._id}
                                className="border-2 border-black bg-[#024BAB] text-white px-3 py-1 text-xs font-bold disabled:opacity-60"
                              >
                                {updatingId === u._id ? "..." : "Save"}
                              </button>
                              <button onClick={() => setEditUser(null)} className="border-2 border-black px-3 py-1 text-xs font-bold">
                                Cancel
                              </button>
                            </div>
                          ) : !isMe && u.role !== "COMPANY_OWNER" ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => { setEditUser(u); setEditRole(u.role); }}
                                title="Change role"
                                className="border-2 border-black p-1.5 hover:bg-[#EFF5FF]"
                              >
                                <Shield className="w-3.5 h-3.5" />
                              </button>
                              {u.status === "SUSPENDED" ? (
                                <button
                                  onClick={() => handleReactivate(u)}
                                  disabled={updatingId === u._id}
                                  title="Reactivate"
                                  className="border-2 border-black p-1.5 hover:bg-green-50 disabled:opacity-60"
                                >
                                  <RefreshCw className="w-3.5 h-3.5 text-green-600" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleDeactivate(u)}
                                  disabled={updatingId === u._id}
                                  title="Deactivate"
                                  className="border-2 border-black p-1.5 hover:bg-red-50 disabled:opacity-60"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Roles reference */}
        <div className="border-2 border-black p-4">
          <h3 className="font-display font-bold text-sm mb-3 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#024BAB]" /> Role Permissions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {[{ value: "COMPANY_OWNER", label: "Company Owner", desc: "Full access + billing + user management" }, ...ROLES].map((r) => (
              <div key={r.value} className="flex items-start gap-2 text-xs">
                <span className={`px-1.5 py-0.5 border font-semibold shrink-0 ${ROLE_PILL[r.value] || "bg-gray-100 text-gray-600 border-gray-300"}`}>
                  {r.label}
                </span>
                <span className="text-muted-foreground">{r.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="border-2 border-black bg-white w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b-2 border-black bg-[#024BAB]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-white" />
                <h2 className="font-display font-bold text-base text-white">Invite Team Member</h2>
              </div>
              <button onClick={() => setShowInvite(false)} className="text-white hover:bg-white/20 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Full Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Rahul Sharma"
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Email Address *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="rahul@company.com"
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB]"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full border-2 border-black px-3 py-2 text-sm outline-none focus:border-[#024BAB] bg-white"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>
                  ))}
                </select>
              </div>
              <div className="bg-[#EFF5FF] border-2 border-[#024BAB]/20 px-3 py-2 text-xs text-[#024BAB]">
                A login email with a temporary password will be sent to the invitee. They must change their password on first login.
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t-2 border-black">
              <button onClick={() => setShowInvite(false)} className="border-2 border-black bg-white px-4 py-2 text-sm flex-1 font-bold">
                Cancel
              </button>
              <button
                onClick={handleInvite}
                disabled={saving}
                className="border-2 border-black bg-[#024BAB] text-white px-4 py-2 text-sm flex-1 font-bold disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <Mail className="w-4 h-4" />
                {saving ? "Sending..." : "Send Invite"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
