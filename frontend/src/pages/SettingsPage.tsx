import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { tenantAPI, securityAPI, billingAPI } from "@/services/api";
import { Settings, Save, Building2, CheckCircle, QrCode, Printer, ShieldCheck, KeyRound, History } from "lucide-react";

interface TenantSettings {
  invoicePrefix: string;
  simpleCounterMode: boolean;
  roundOffMode: string;
  printTemplate: string;
  enableHsnSac: boolean;
  enableInventory: boolean;
  enableKot: boolean;
  enableKhata: boolean;
}

interface TenantProfile {
  companyName: string;
  gstin: string;
  pan: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  businessType: string;
  gstType: string;
  industryProfile: string;
  upiId: string;
  upiName: string;
  settings: TenantSettings;
}

export default function SettingsPage() {
  const { tenant, refreshTenant } = useAuth();
  const [form, setForm] = useState<TenantProfile>({
    companyName: "",
    gstin: "",
    pan: "",
    mobile: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    businessType: "",
    gstType: "REGULAR",
    industryProfile: "GENERAL",
    upiId: "",
    upiName: "",
    settings: {
      invoicePrefix: "INV",
      simpleCounterMode: false,
      roundOffMode: "AUTO",
      printTemplate: "A4",
      enableHsnSac: true,
      enableInventory: true,
      enableKot: false,
      enableKhata: true,
    },
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [gstinMsg, setGstinMsg] = useState("");

  // Security & Audit state
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [totpSecret, setTotpSecret] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [sessions, setSessions] = useState<{ sid: string; userAgent?: string; createdAt: string }[]>([]);
  const [auditLogs, setAuditLogs] = useState<{ _id: string; action: string; description: string; createdAt: string }[]>([]);
  const [pwForm, setPwForm] = useState({ current: "", next: "" });
  const [secMsg, setSecMsg] = useState("");

  const loadSecurity = () => {
    securityAPI.sessions().then((r) => {
      setTwoFAEnabled(Boolean(r.data.twoFAEnabled));
      setSessions(r.data.sessions || []);
    }).catch(() => {});
    securityAPI.auditLogs(15).then((r) => setAuditLogs(r.data.logs || [])).catch(() => {});
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  useEffect(() => {
    tenantAPI.getProfile().then((r) => {
      const d = r.data;
      setForm({
        companyName: d.companyName || "",
        gstin: d.gstin || "",
        pan: d.pan || "",
        mobile: d.mobile || "",
        address: d.address || "",
        city: d.city || "",
        state: d.state || "",
        pincode: d.pincode || "",
        businessType: d.businessType || "",
        gstType: d.gstType || "REGULAR",
        industryProfile: d.industryProfile || "GENERAL",
        upiId: d.upiId || "",
        upiName: d.upiName || "",
        settings: {
          invoicePrefix: d.settings?.invoicePrefix || "INV",
          simpleCounterMode: Boolean(d.settings?.simpleCounterMode),
          roundOffMode: d.settings?.roundOffMode || "AUTO",
          printTemplate: d.settings?.printTemplate || "A4",
          enableHsnSac: d.settings?.enableHsnSac !== false,
          enableInventory: d.settings?.enableInventory !== false,
          enableKot: Boolean(d.settings?.enableKot),
          enableKhata: d.settings?.enableKhata !== false,
        },
      });
    });
  }, []);

  const set =
    (k: keyof Omit<TenantProfile, "settings">) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const setSetting = <K extends keyof TenantSettings>(k: K, val: TenantSettings[K]) => {
    setForm((f) => ({ ...f, settings: { ...f.settings, [k]: val } }));
  };

  const checkGstin = async () => {
    if (!form.gstin) return;
    setGstinMsg("");
    try {
      const r = await tenantAPI.validateGstin(form.gstin);
      setGstinMsg(`Valid (${r.data.stateName}, PAN ${r.data.pan})`);
      if (!form.state) setForm((f) => ({ ...f, state: r.data.stateName, pan: r.data.pan }));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Invalid GSTIN";
      setGstinMsg(`Error: ${msg}`);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await tenantAPI.updateProfile(form as unknown as Record<string, unknown>);
      await refreshTenant();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Save failed";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, key: keyof Omit<TenantProfile, "settings">, placeholder = "") => (
    <div>
      <label className="block text-sm font-bold text-black mb-1.5">
        {label}
      </label>
      <input
        value={form[key]}
        onChange={set(key)}
        placeholder={placeholder}
        className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
      />
    </div>
  );

  const handleUpgradePlan = async (planCode: string) => {
    try {
      const { data } = await billingAPI.createOrder({ plan: planCode, isYearly: false });
      const win = window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } };

      if (win.Razorpay && data.keyId && !String(data.keyId).includes("placeholder")) {
        const rzp = new win.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "NestGST by Pixelate Nest",
          description: `${planCode} Monthly Plan (incl. 18% GST)`,
          order_id: data.orderId,
          handler: async (resp: Record<string, string>) => {
            await billingAPI.verifyPayment({
              plan: planCode,
              isYearly: false,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            await refreshTenant();
            alert(`Plan ${planCode} activated!`);
          },
          theme: { color: "#024BAB" },
        });
        rzp.open();
      } else {
        await billingAPI.verifyPayment({
          plan: planCode,
          isYearly: false,
          razorpayOrderId: data.orderId,
          razorpayPaymentId: `pay_test_${Date.now()}`,
        });
        await refreshTenant();
        alert(`Test mode: ${planCode} plan activated (₹${(data.amount / 100).toFixed(2)} incl. GST)!`);
      }
    } catch (err: unknown) {
      alert(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Payment failed",
      );
    }
  };

  return (
    <AppLayout title="Settings">
      <div className="space-y-5 max-w-2xl">
        {/* Company Info */}
        <div className="border-2 border-black p-5">
          <div className="flex items-center gap-2 mb-5">
            <Building2 className="w-5 h-5 text-[#024BAB]" />
            <h3 className="font-display font-bold text-base">
              Company Information
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("Company Name", "companyName", "ABC Traders")}
            {field("GSTIN", "gstin", "27AABCU9603R1ZX")}
            {field("PAN", "pan", "AABCU9603R")}
            {field("Mobile", "mobile", "9876543210")}
          </div>
          <div className="mt-4">
            {field("Address", "address", "Shop No. 12, Main Market")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            {field("City", "city", "Mumbai")}
            {field("State", "state", "Maharashtra")}
            {field("Pincode", "pincode", "400001")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-bold text-black mb-1.5">
                Billing / Tax Mode
              </label>
              <select
                value={form.gstType}
                onChange={set("gstType")}
                className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
              >
                <option value="NON_GST">Non-GST / Unregistered (Cash Memo)</option>
                <option value="COMPOSITION">Composition Scheme (Bill of Supply)</option>
                <option value="EXEMPT">Exempt / Nil-Rated</option>
                <option value="REGULAR">Regular GST (CGST+SGST / IGST)</option>
                <option value="SEZ">SEZ / Export (LUT or IGST)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1.5">
                Industry Profile
              </label>
              <select
                value={form.industryProfile}
                onChange={set("industryProfile")}
                className="border-2 border-black w-full px-3 py-2.5 text-sm focus:outline-none focus:border-[#024BAB]"
              >
                <option value="MICRO_RETAIL">Micro-retail / Chai Tapri / Street Food</option>
                <option value="RESTAURANT">Restaurant / Cafe / Cloud Kitchen</option>
                <option value="KIRANA">Kirana / Retail POS</option>
                <option value="PHARMA">Pharma / FMCG</option>
                <option value="MANUFACTURING">Manufacturing / Packaging / Print</option>
                <option value="WHOLESALE">Wholesale / Distribution</option>
                <option value="SERVICES">Services / Agency / Freelancer</option>
                <option value="SUBSCRIPTIONS">Gym / Academy / Subscriptions</option>
                <option value="GENERAL">General Business</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex items-end gap-2">
            <div className="flex-1">
              {field("Business Type Note", "businessType", "Tea Stall / Kirana / SaaS Agency")}
            </div>
            <button
              type="button"
              onClick={checkGstin}
              className="border-2 border-black px-3 py-2.5 text-xs font-bold bg-gray-50 hover:bg-gray-100"
            >
              Verify GSTIN Checksum
            </button>
          </div>
          {gstinMsg && (
            <p className={`text-xs mt-2 font-semibold ${gstinMsg.startsWith("Valid") ? "text-green-700" : "text-red-600"}`}>
              {gstinMsg}
            </p>
          )}
        </div>

        {/* UPI & Payment QR */}
        <div className="border-2 border-black p-5">
          <div className="flex items-center gap-2 mb-4">
            <QrCode className="w-5 h-5 text-[#024BAB]" />
            <h3 className="font-display font-bold text-base">UPI QR & Counter Payments</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("UPI ID (VPA)", "upiId", "shop@okicici")}
            {field("UPI Display Name", "upiName", "Sharma Chai Corner")}
          </div>
        </div>

        {/* Receipt, Numbering & Mode Toggles */}
        <div className="border-2 border-black p-5">
          <div className="flex items-center gap-2 mb-4">
            <Printer className="w-5 h-5 text-[#024BAB]" />
            <h3 className="font-display font-bold text-base">Receipt, Numbering & Features</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-black mb-1.5">Prefix</label>
              <input
                value={form.settings.invoicePrefix}
                onChange={(e) => setSetting("invoicePrefix", e.target.value)}
                className="border-2 border-black w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1.5">Round-Off Rule</label>
              <select
                value={form.settings.roundOffMode}
                onChange={(e) => setSetting("roundOffMode", e.target.value)}
                className="border-2 border-black w-full px-3 py-2 text-sm"
              >
                <option value="AUTO">Nearest Rupee (Auto)</option>
                <option value="UP">Round Up</option>
                <option value="DOWN">Round Down</option>
                <option value="NONE">Exact Paise (No Round-off)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-1.5">Print Template</label>
              <select
                value={form.settings.printTemplate}
                onChange={(e) => setSetting("printTemplate", e.target.value)}
                className="border-2 border-black w-full px-3 py-2 text-sm"
              >
                <option value="A4">A4 Tax/Standard Invoice</option>
                <option value="THERMAL_80MM">80mm Thermal POS</option>
                <option value="THERMAL_58MM">58mm Mini Thermal</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-xs font-semibold">
            {(
              [
                ["simpleCounterMode", "Simple Counter Receipts (CM-0001)"],
                ["enableHsnSac", "Show HSN/SAC Codes"],
                ["enableInventory", "Track Inventory Stock"],
                ["enableKot", "Kitchen Order Tickets (KOT)"],
                ["enableKhata", "Customer Khata / Udhaar"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 border border-gray-300 p-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.settings[key]}
                  onChange={(e) => setSetting(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Plan Info */}
        <div className="border-2 border-black p-5 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#024BAB]" />
              <h3 className="font-display font-bold text-base">Sales-Based Subscription Plans (Razorpay Test)</h3>
            </div>
            <span className="border-2 border-[#024BAB] px-3 py-1 text-xs font-bold text-[#024BAB]">
              Current: {tenant?.plan || "MICRO_1L"}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { code: "MICRO_1L", name: "Micro", limit: "Up to ₹1 Lakh / mo", price: "₹299 + GST" },
              { code: "GROWTH_5L", name: "Growth", limit: "Up to ₹5 Lakh / mo", price: "₹499 + GST" },
              { code: "SCALE_10L", name: "Scale", limit: "Up to ₹10 Lakh / mo", price: "₹799 + GST" },
              { code: "UNLIMITED", name: "Unlimited", limit: "No Sales Limit", price: "₹1,999 + GST" },
            ].map((p) => {
              const isCurrent = tenant?.plan === p.code;
              const handleUpgradePlan = async (planCode: string) => {
    try {
      const { data } = await billingAPI.createOrder({ plan: planCode, isYearly: false });
      const win = window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } };

      if (win.Razorpay && data.keyId && !String(data.keyId).includes("placeholder")) {
        const rzp = new win.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "NestGST by Pixelate Nest",
          description: `${planCode} Monthly Plan (incl. 18% GST)`,
          order_id: data.orderId,
          handler: async (resp: Record<string, string>) => {
            await billingAPI.verifyPayment({
              plan: planCode,
              isYearly: false,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            await refreshTenant();
            alert(`Plan ${planCode} activated!`);
          },
          theme: { color: "#024BAB" },
        });
        rzp.open();
      } else {
        await billingAPI.verifyPayment({
          plan: planCode,
          isYearly: false,
          razorpayOrderId: data.orderId,
          razorpayPaymentId: `pay_test_${Date.now()}`,
        });
        await refreshTenant();
        alert(`Test mode: ${planCode} plan activated (₹${(data.amount / 100).toFixed(2)} incl. GST)!`);
      }
    } catch (err: unknown) {
      alert(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Payment failed",
      );
    }
  };

  return (
                <div
                  key={p.code}
                  className={`border-2 border-black p-3 flex flex-col justify-between ${isCurrent ? "bg-[#EFF5FF]" : "bg-white"}`}
                >
                  <div>
                    <div className="font-bold text-sm">{p.name}</div>
                    <div className="text-muted-foreground mt-0.5">{p.limit}</div>
                    <div className="font-display font-bold text-base text-[#024BAB] mt-2">{p.price}/mo</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpgradePlan(p.code)}
                    disabled={isCurrent}
                    className={`mt-3 w-full border-2 border-black py-1.5 text-xs font-bold ${
                      isCurrent ? "bg-gray-200 text-gray-600" : "bg-[#FA731C] text-white hover:bg-[#024BAB]"
                    }`}
                  >
                    {isCurrent ? "Active Plan" : "Pay with Razorpay"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Save button */}
        {error && (
          <p className="text-sm text-red-600 font-semibold border-2 border-red-500 px-4 py-2">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="border-2 border-black bg-[#024BAB] text-white px-5 py-2.5 text-sm flex items-center gap-2 font-bold disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-green-700 text-sm font-semibold">
              <CheckCircle className="w-4 h-4" />
              Saved successfully
            </span>
          )}
        </div>

        {/* Account Security: 2FA, Password, Active Sessions */}
        <div className="border-2 border-black p-5 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#024BAB]" />
              <h3 className="font-display font-bold text-base">Account Security & 2FA</h3>
            </div>
            <span className={`text-xs font-bold px-2 py-0.5 border border-black ${twoFAEnabled ? "bg-[#00C48C] text-black" : "bg-gray-100"}`}>
              {twoFAEnabled ? "2FA ACTIVE" : "2FA OFF"}
            </span>
          </div>

          {secMsg && <p className="text-xs font-bold text-[#024BAB]">{secMsg}</p>}

          {!twoFAEnabled ? (
            <div className="space-y-2">
              {!totpSecret ? (
                <button
                  type="button"
                  onClick={async () => {
                    const r = await securityAPI.setup2FA();
                    setTotpSecret(r.data.secret);
                  }}
                  className="border-2 border-black px-3 py-2 text-xs font-bold bg-[#EFF5FF]"
                >
                  Enable TOTP 2FA (Authenticator App)
                </button>
              ) : (
                <div className="border border-black p-3 bg-gray-50 space-y-2 text-xs">
                  <div>Secret Key: <code className="font-mono font-bold">{totpSecret}</code></div>
                  <div className="flex gap-2">
                    <input
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="6-digit code"
                      className="border-2 border-black px-2.5 py-1.5 text-xs w-36 bg-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await securityAPI.enable2FA(totpCode);
                        setTotpSecret("");
                        setTotpCode("");
                        setSecMsg("2FA enabled");
                        loadSecurity();
                      }}
                      className="border-2 border-black bg-[#024BAB] text-white px-3 py-1.5 text-xs font-bold"
                    >
                      Verify & Enable
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const r = await securityAPI.generateBackupCodes();
                  setBackupCodes(r.data.codes || []);
                }}
                className="border-2 border-black px-3 py-1.5 text-xs font-bold bg-white"
              >
                Generate Backup Codes
              </button>
              <button
                type="button"
                onClick={async () => {
                  const pw = prompt("Enter your password to disable 2FA:");
                  if (!pw) return;
                  await securityAPI.disable2FA(pw);
                  setSecMsg("2FA disabled");
                  loadSecurity();
                }}
                className="border-2 border-red-500 text-red-600 px-3 py-1.5 text-xs font-bold bg-white"
              >
                Disable 2FA
              </button>
            </div>
          )}

          {backupCodes.length > 0 && (
            <div className="border border-black p-3 bg-amber-50 text-xs">
              <div className="font-bold mb-1">Save these one-time backup codes:</div>
              <div className="font-mono grid grid-cols-4 gap-1">
                {backupCodes.map((c) => <span key={c}>{c}</span>)}
              </div>
            </div>
          )}

          {/* Change Password */}
          <div className="pt-2 border-t space-y-2">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> Change Password
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
                placeholder="Current password"
                className="border-2 border-black px-2.5 py-1.5 text-xs"
              />
              <input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
                placeholder="New password (8+ chars)"
                className="border-2 border-black px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await securityAPI.changePassword(pwForm.current, pwForm.next);
                  setPwForm({ current: "", next: "" });
                  setSecMsg("Password updated & other sessions revoked");
                  loadSecurity();
                }}
                className="border-2 border-black bg-black text-white px-3 py-1.5 text-xs font-bold"
              >
                Update Password
              </button>
            </div>
          </div>

          {/* Active Sessions */}
          <div className="pt-2 border-t space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Active Sessions ({sessions.length})</span>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={() => securityAPI.revokeOtherSessions().then(loadSecurity)}
                  className="text-xs font-bold text-red-600 underline"
                >
                  Revoke Other Sessions
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-32 overflow-y-auto text-[11px]">
              {sessions.map((s) => (
                <div key={s.sid} className="flex justify-between items-center border border-gray-200 p-1.5">
                  <span className="truncate max-w-xs">{s.userAgent || "Session"}</span>
                  <button
                    type="button"
                    onClick={() => securityAPI.revokeSession(s.sid).then(loadSecurity)}
                    className="text-red-600 font-bold ml-2"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Immutable Audit Trail */}
        <div className="border-2 border-black p-5 bg-white space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#024BAB]" />
            <h3 className="font-display font-bold text-base">Immutable Audit Trail</h3>
          </div>
          <div className="divide-y max-h-56 overflow-y-auto text-xs">
            {auditLogs.map((l) => (
              <div key={l._id} className="py-2 flex justify-between gap-3">
                <div>
                  <span className="font-bold">{l.action}</span> — {l.description}
                </div>
                <span className="text-muted-foreground shrink-0">
                  {new Date(l.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="text-muted-foreground py-2">No audit events recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
