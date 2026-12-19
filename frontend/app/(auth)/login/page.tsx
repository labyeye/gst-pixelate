"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, AlertCircle, ArrowRight, Receipt } from "lucide-react";
import { toast } from "sonner";
import { authAPI } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res: any = await authAPI.login({ email, password });
      setAuth(res.user, res.accessToken, res.refreshToken);
      toast.success(`Welcome back, ${res.user.name}!`);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0FDF4] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Neubrutalism background blobs */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-[#047857] opacity-5 -translate-y-1/3 translate-x-1/3" />
      <div className="absolute bottom-0 left-0 w-56 h-56 bg-[#F97316] opacity-5 translate-y-1/3 -translate-x-1/3" />
      <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-[#047857] opacity-3 rotate-45" />

      {/* Card */}
      <div className="w-full max-w-md border-2 border-black bg-white nb-shadow-lg relative z-10 animate-fade-in">
        {/* Top accent */}
        <div className="h-2 bg-[#047857] border-b-2 border-black" />

        <div className="p-8 md:p-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8 justify-center">
            <div className="w-12 h-12 bg-[#047857] border-2 border-black nb-shadow flex items-center justify-center">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-display font-black text-2xl text-black leading-none">
                NestGST
              </p>
              <p className="text-xs font-bold text-[#047857] uppercase tracking-widest">
                GST ERP Platform
              </p>
            </div>
          </div>

          <div className="mb-7">
            <h1 className="text-2xl font-display font-black text-black">
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Sign in to your workspace
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border-2 border-red-500 text-red-600 text-sm px-3 py-2.5 mb-5 nb-shadow-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="you@company.com"
                className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium bg-white focus:outline-none focus:border-[#047857] nb-shadow-sm"
                required
                autoComplete="email"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-black text-black uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="flex border-2 border-black nb-shadow-sm">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Your password"
                  className="flex-1 px-3 py-2.5 text-sm font-medium bg-white focus:outline-none"
                  required
                  autoComplete="current-password"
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

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-[#047857] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={cn(
                "w-full py-3 text-sm font-black uppercase tracking-wide nb-btn",
                loading
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-[#047857] text-white hover:bg-[#065f46]",
              )}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Sign In <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t-2 border-dashed border-black/20 text-center">
            <p className="text-sm text-muted-foreground">
              Don&apos;t have a workspace?{" "}
              <Link
                href="/register"
                className="font-black text-[#047857] hover:underline"
              >
                Start free trial
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom note */}
      <p className="mt-6 text-xs text-muted-foreground text-center">
        🔒 Secured with end-to-end encryption · GST compliant platform
      </p>
    </div>
  );
}
