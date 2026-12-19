import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Check } from "lucide-react";
import { authAPI } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    companyName: "",
    gstType: "NON_GST",
    industryProfile: "MICRO_RETAIL",
    gstin: "",
    ownerName: "",
    email: "",
    mobile: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authAPI.register(form);
      const result = await login(form.email, form.password);
      if (result.success) navigate("/");
      else setError("Registered! Please log in.");
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Registration failed",
      );
    } finally {
      setLoading(false);
    }
  };

  const isGstRequired = ["REGULAR", "COMPOSITION", "SEZ"].includes(form.gstType);

  const fields = [
    {
      key: "companyName",
      label: "Business / Shop Name",
      type: "text",
      placeholder: "Sharma Chai & Snacks / Acme Pvt Ltd",
      required: true,
    },
    ...(isGstRequired
      ? [
          {
            key: "gstin" as const,
            label: "GSTIN",
            type: "text",
            placeholder: "27AABCU9603R1ZX",
            required: true,
          },
        ]
      : []),
    {
      key: "ownerName",
      label: "Owner Name",
      type: "text",
      placeholder: "Rajesh Sharma",
      required: true,
    },
    {
      key: "email",
      label: "Email",
      type: "email",
      placeholder: "owner@shop.com",
      required: true,
    },
    { key: "mobile", label: "Mobile", type: "tel", placeholder: "9876543210", required: true },
    {
      key: "password",
      label: "Password",
      type: "password",
      placeholder: "Min 8 characters",
      required: true,
    },
  ];

  return (
    <div className="min-h-screen bg-white flex">
      <div className="hidden lg:flex w-1/2 bg-[#024BAB] border-r-2 border-black flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white border-2 border-black flex items-center justify-center">
            <span className="text-[#024BAB] font-display font-bold text-lg">
              G
            </span>
          </div>
          <span className="font-display font-bold text-white text-2xl">
            NestGST
          </span>
        </div>
        <div>
          <h1 className="font-display font-bold text-5xl text-white leading-tight mb-6">
            Start your GST journey today.
          </h1>
          <div className="space-y-3">
            {[
              "Automated GST return filing",
              "Real-time Tally ERP sync",
              "GSTR-1, 3B, ITC tracking",
              "Multi-branch support",
              "Secure & compliant",
            ].map((f) => (
              <div
                key={f}
                className="flex items-center gap-3 text-white/90 text-sm font-medium"
              >
                <div className="w-5 h-5 border-2 border-white/60 bg-white/10 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </div>
                {f}
              </div>
            ))}
          </div>
        </div>
        <div />
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <h2 className="font-display font-bold text-3xl text-black mb-1">
            Create account
          </h2>
          <p className="text-muted-foreground text-sm mb-6">
            Set up your GST workspace in 30 seconds
          </p>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border-2 border-[#EF4444] text-[#EF4444] text-sm px-3 py-2.5 mb-4">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 login-anim">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-black mb-1">
                  Tax / Billing Mode
                </label>
                <select
                  value={form.gstType}
                  onChange={(e) => set("gstType", e.target.value)}
                  className="border-2 w-full px-2.5 py-2 text-xs font-semibold bg-white"
                >
                  <option value="NON_GST">Non-GST / Unregistered</option>
                  <option value="REGULAR">Regular GST</option>
                  <option value="COMPOSITION">Composition Scheme</option>
                  <option value="EXEMPT">Exempt / Nil-Rated</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-black mb-1">
                  Business Profile
                </label>
                <select
                  value={form.industryProfile}
                  onChange={(e) => set("industryProfile", e.target.value)}
                  className="border-2 w-full px-2.5 py-2 text-xs font-semibold bg-white"
                >
                  <option value="MICRO_RETAIL">Chai Tapri / Street Food</option>
                  <option value="KIRANA">Kirana / Retail</option>
                  <option value="RESTAURANT">Restaurant / Cafe</option>
                  <option value="PHARMA">Pharma / FMCG</option>
                  <option value="SERVICES">Freelancer / Agency</option>
                  <option value="WHOLESALE">Wholesale / Distribution</option>
                  <option value="MANUFACTURING">Manufacturing / Print</option>
                  <option value="SUBSCRIPTIONS">Gym / Academy</option>
                  <option value="GENERAL">General Business</option>
                </select>
              </div>
            </div>
            {fields.map(({ key, label, type, placeholder, required }) => (
              <div key={key}>
                <label className="block text-sm font-bold text-black mb-1">
                  {label}
                </label>
                <input
                  type={type}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={placeholder}
                  className="border-2 w-full px-3 py-2.5 text-sm"
                  required={required}
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={loading}
              className="border-2 w-full bg-[#FA731C] text-white py-3 text-sm font-bold mt-2 hover:bg-[#024BAB] transition-colors"
            >
              {loading ? "Creating account..." : "Create Account →"}
            </button>
          </form>

          <p className="text-xs text-center text-muted-foreground mt-4">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-black underline hover:text-[#024BAB] transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
