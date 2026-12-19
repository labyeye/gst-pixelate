import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Zap,
  FileText,
  Wallet,
  BarChart2,
} from "lucide-react";

function PrivacyFooter() {
  return (
    <p className="text-xs text-gray-500 mt-6 text-center">
      © 2026 Pixelate Nest. All rights reserved.{" "}
      <a
        href="https://www.pixelatenest.com/legal/privacy-policy.html"
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-[#024BAB] hover:underline"
      >
        Privacy Policy
      </a>
      {" · "}
      <a
        href="https://www.pixelatenest.com/legal/terms-of-service.html"
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-[#024BAB] hover:underline"
      >
        Terms of Service
      </a>
    </p>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) navigate("/");
    else setError(result.error || "Login failed. Please check your credentials.");
  };

  const features = [
    { icon: Zap, label: "1-Tap Fast POS" },
    { icon: FileText, label: "Non-GST & GST" },
    { icon: Wallet, label: "Khata & UPI QR" },
    { icon: BarChart2, label: "Reports & Tally" },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel — matching hrms-pixelate */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#024BAB] flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 bg-white border-2 border-black flex items-center justify-center nb-shadow-sm">
            <span className="text-[#024BAB] font-display font-bold text-xl">G</span>
          </div>
          <div>
            <span className="font-display font-bold text-white text-2xl block leading-none">
              NestGST
            </span>
            <span className="text-white/70 text-xs font-medium">
              by Pixelate Nest
            </span>
          </div>
        </div>

        {/* Mini Neo-Brutalist Preview Card */}
        <div className="relative z-10 bg-white border-2 border-black p-5 nb-shadow-lg max-w-md mx-auto w-full">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              All-India Billing Engine
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-[#00C48C] text-black border border-black">
              LIVE
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="border-2 border-black p-2.5 bg-[#EFF5FF]">
              <div className="text-[10px] font-bold text-gray-500">CASH + UPI</div>
              <div className="font-display font-bold text-base text-[#024BAB]">₹18,450</div>
            </div>
            <div className="border-2 border-black p-2.5 bg-orange-50">
              <div className="text-[10px] font-bold text-gray-500">KHATA DUE</div>
              <div className="font-display font-bold text-base text-[#FA731C]">₹4,200</div>
            </div>
            <div className="border-2 border-black p-2.5 bg-green-50">
              <div className="text-[10px] font-bold text-gray-500">TAX MODE</div>
              <div className="font-display font-bold text-xs text-black mt-1">NON-GST / GST</div>
            </div>
          </div>
          <div className="text-xs text-gray-600 font-medium">
            Chai tapri cash memos, Composition Bills of Supply, or full GSTR-1/3B — switch anytime.
          </div>
        </div>

        <div className="relative z-10 space-y-4">
          <h1 className="text-3xl xl:text-4xl font-display font-bold text-white leading-tight">
            Every bill. Every tax mode. One place.
          </h1>
          <div className="flex flex-wrap gap-2">
            {features.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-2 text-white text-sm font-bold"
              >
                <Icon className="w-4 h-4 text-white/80" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 bg-white flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="w-10 h-10 bg-[#024BAB] border-2 border-black flex items-center justify-center">
              <span className="text-white font-display font-bold text-lg">G</span>
            </div>
            <span className="font-display font-bold text-2xl text-black">
              NestGST
            </span>
          </div>

          <div className="mb-8">
            <h2 className="font-display font-bold text-3xl text-black mb-1">
              Welcome back
            </h2>
            <p className="text-sm text-gray-500 font-medium">
              Sign in to your NestGST workspace
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-[#EF4444]/10 border-2 border-[#EF4444] text-[#EF4444] text-sm px-3 py-2.5 mb-5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 login-anim">
            <div>
              <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="you@company.com"
                className="w-full px-4 py-3 border-2 border-black text-sm font-medium bg-white"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="flex border-2 border-black no-nb bg-white">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter your password"
                  className="flex-1 px-4 py-3 bg-white text-sm font-medium outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="px-3 border-l-2 border-black hover:bg-gray-50 transition-colors"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4 text-black" />
                  ) : (
                    <Eye className="w-4 h-4 text-black" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="nb-btn w-full bg-[#024BAB] text-white py-3.5 text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#FA731C] disabled:opacity-60"
            >
              {loading ? (
                "Signing in..."
              ) : (
                <>
                  Sign In <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-center text-gray-500 mt-6">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-bold text-black underline hover:text-[#FA731C] transition-colors"
            >
              Create free workspace
            </Link>
          </p>

          <PrivacyFooter />
        </div>
      </div>
    </div>
  );
}
