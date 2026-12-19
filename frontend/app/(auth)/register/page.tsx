"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Receipt,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { authAPI } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    companyName: "",
    gstin: "",
    mobile: "",
    email: "",
    password: "",
    ownerName: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key: string, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (form.gstin.length !== 15) {
      setError("GSTIN must be 15 characters");
      return;
    }
    setLoading(true);
    try {
      await authAPI.register(form);
      toast.success("Registration successful! Please verify your email.");
      router.push(`/onboarding?email=${encodeURIComponent(form.email)}`);
    } catch (err: any) {
      setError(err?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    "14-day free trial, no credit card required",
    "GST invoicing & filing (GSTR-1, 3B)",
    "Multi-branch support",
    "Accounting & inventory management",
  ];

  return (
    <div className="min-h-screen bg-[#F0FDF4] flex flex-col lg:flex-row">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-[#047857] border-r-2 border-black flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-white border-2 border-black nb-shadow flex items-center justify-center">
              <Receipt className="w-6 h-6 text-[#047857]" />
            </div>
            <div>
              <p className="font-display font-black text-2xl text-white leading-none">
                NestGST
              </p>
              <p className="text-xs font-bold text-green-200 uppercase tracking-widest">
                GST ERP Platform
              </p>
            </div>
          </div>

          <h2 className="font-display font-black text-4xl text-white leading-tight mb-6">
            GST compliance
            <br />
            made simple.
          </h2>
          <p className="text-green-100 text-sm leading-relaxed mb-10">
            Join thousands of Indian businesses managing their GST, accounting,
            and inventory in one powerful platform.
          </p>

          <div className="space-y-3">
            {features.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <div className="w-5 h-5 bg-[#A3E635] border-2 border-black flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-black" />
                </div>
                <span className="text-sm font-medium text-white">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-2 border-black/30 bg-white/10 p-4">
          <p className="text-xs font-bold text-green-200 uppercase tracking-wider mb-2">
            Trusted by
          </p>
          <p className="font-display font-black text-3xl text-white">2,400+</p>
          <p className="text-sm text-green-100">businesses across India</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-lg border-2 border-black bg-white nb-shadow-lg animate-fade-in">
          <div className="h-2 bg-[#047857] border-b-2 border-black" />
          <div className="p-8">
            {/* Mobile logo */}
            <div className="flex lg:hidden items-center gap-2 mb-6">
              <Receipt className="w-6 h-6 text-[#047857]" />
              <span className="font-display font-black text-xl">NestGST</span>
            </div>

            <div className="mb-6">
              <h1 className="text-2xl font-display font-black text-black">
                Create your workspace
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Start your 14-day free trial
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border-2 border-red-500 text-red-600 text-sm px-3 py-2.5 mb-5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                    Company Name
                  </label>
                  <input
                    value={form.companyName}
                    onChange={(e) => update("companyName", e.target.value)}
                    placeholder="Acme Traders Pvt Ltd"
                    className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                    Owner Name
                  </label>
                  <input
                    value={form.ownerName}
                    onChange={(e) => update("ownerName", e.target.value)}
                    placeholder="Rajesh Kumar"
                    className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                  GSTIN
                </label>
                <input
                  value={form.gstin}
                  onChange={(e) =>
                    update("gstin", e.target.value.toUpperCase())
                  }
                  placeholder="27AAPFU0939F1ZV"
                  maxLength={15}
                  className="w-full px-3 py-2.5 border-2 border-black text-sm font-mono font-medium nb-shadow-sm focus:outline-none focus:border-[#047857] uppercase"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="admin@acme.com"
                    className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                    Mobile
                  </label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => update("mobile", e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="flex border-2 border-black nb-shadow-sm">
                  <input
                    type={showPw ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => update("password", e.target.value)}
                    placeholder="Min 8 characters"
                    className="flex-1 px-3 py-2.5 text-sm font-medium bg-white focus:outline-none"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="px-3 border-l-2 border-black bg-white hover:bg-gray-50"
                  >
                    {showPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                By creating an account you agree to our{" "}
                <Link
                  href="/terms"
                  className="font-bold text-[#047857] hover:underline"
                >
                  Terms
                </Link>{" "}
                &{" "}
                <Link
                  href="/privacy"
                  className="font-bold text-[#047857] hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>

              <button
                type="submit"
                disabled={loading}
                className={cn(
                  "w-full py-3 text-sm font-black uppercase tracking-wide nb-btn",
                  loading
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-[#047857] text-white",
                )}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Creating workspace...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Create Free Workspace <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </button>
            </form>

            <div className="mt-5 text-center">
              <p className="text-sm text-muted-foreground">
                Already have a workspace?{" "}
                <Link
                  href="/login"
                  className="font-black text-[#047857] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
