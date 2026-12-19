import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/services/api";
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
  ShieldCheck,
  Mail,
  Lock,
  User as UserIcon,
  Store,
  Phone,
} from "lucide-react";
import nestgstLogoBg from "@/assets/NestGSTLogowithBG.png";
import nestgstLogoNoBg from "@/assets/NestGSTLogoNoBG.png";

function PrivacyFooter() {
  return (
    <p className="text-xs text-gray-500 mt-4 text-center">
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

export default function LoginPage({
  defaultMode = "login",
}: {
  defaultMode?: "login" | "register";
}) {
  const { login, completeLogin } = useAuth();
  const navigate = useNavigate();
  const isRegister = defaultMode === "register";

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 2FA state
  const [needs2FA, setNeeds2FA] = useState(false);
  const [pendingToken, setPendingToken] = useState("");
  const [tfaCode, setTfaCode] = useState("");

  // Register state
  const [showRegPw, setShowRegPw] = useState(false);
  const [regForm, setRegForm] = useState({
    ownerName: "",
    companyName: "",
    gstType: "NON_GST",
    gstin: "",
    mobile: "",
    email: "",
    password: "",
  });
  const isGstRequired = ["REGULAR", "COMPOSITION", "SEZ"].includes(regForm.gstType);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate("/");
    } else if (result.requires2FA) {
      setNeeds2FA(true);
      setPendingToken(result.pendingToken || "");
    } else {
      setError(result.error || "Login failed. Please check your credentials.");
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await authAPI.verify2FA(pendingToken, tfaCode.trim());
      const t = res.data.accessToken || res.data.token;
      completeLogin(res.data.user, t, res.data.user?.tenant ?? null);
      navigate("/");
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Invalid 2FA or backup code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authAPI.register({
        ...regForm,
        industryProfile: regForm.gstType === "NON_GST" ? "MICRO_RETAIL" : "GENERAL",
      });
      const res = await login(regForm.email, regForm.password);
      if (res.success) navigate("/");
      else navigate("/login");
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Registration failed",
      );
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Zap, label: "1-Tap Fast POS" },
    { icon: FileText, label: "Non-GST & GST" },
    { icon: Wallet, label: "Khata & UPI QR" },
    { icon: BarChart2, label: "Reports & Tally" },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel — matching hrms.pixelatenest.com */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#024BAB] flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          <img
            src={nestgstLogoBg}
            alt="NestGST"
            className="h-14 w-auto object-contain bg-white"
          />
        </div>

        {/* Center Preview Card */}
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
              <div className="text-[10px] font-bold text-gray-500">PLANS FROM</div>
              <div className="font-display font-bold text-xs text-black mt-1">₹299/mo + GST</div>
            </div>
          </div>
          <div className="text-xs text-gray-600 font-medium">
            Chai tapri cash memos, Composition Bills of Supply, or full GSTR-1/3B — 2 taps mein bill ready.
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

      {/* Right panel — exact NestHR layout */}
      <div className="flex-1 bg-white flex items-center justify-center p-6 sm:p-10 overflow-y-auto">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <img
              src={nestgstLogoNoBg}
              alt="NestGST"
              className="h-12 w-auto object-contain"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border-2 border-red-400 text-red-600 text-sm px-3 py-2.5 mb-5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {needs2FA ? (
            <>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                  <ShieldCheck className="w-7 h-7 text-[#024BAB]" />
                  <h2 className="text-2xl font-display font-bold text-black">
                    Two-Factor Auth
                  </h2>
                </div>
                <p className="text-sm text-gray-500 font-medium">
                  Enter the 6-digit code from your authenticator app or a backup code.
                </p>
              </div>
              <form onSubmit={handle2FASubmit} className="space-y-5 login-anim">
                <input
                  type="text"
                  value={tfaCode}
                  onChange={(e) => setTfaCode(e.target.value.slice(0, 8))}
                  placeholder="000000"
                  className="w-full px-4 py-3 border-2 border-black text-lg font-bold tracking-[0.5em] text-center bg-white"
                  autoFocus
                  required
                />
                <button
                  type="submit"
                  disabled={loading || tfaCode.length < 6}
                  className="w-full bg-[#024BAB] text-white py-3.5 text-sm font-bold border-2 border-black hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#0a0a0a] transition-all flex items-center justify-center gap-2"
                >
                  {loading ? "Verifying..." : "Verify →"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNeeds2FA(false);
                    setTfaCode("");
                    setError("");
                  }}
                  className="w-full py-2 text-xs font-bold text-gray-500 hover:text-black"
                >
                  ← Back to login
                </button>
              </form>
              <PrivacyFooter />
            </>
          ) : !isRegister ? (
            <>
              <div className="mb-8">
                <h2 className="font-display font-bold text-3xl text-black mb-1">
                  Welcome back
                </h2>
                <p className="text-sm text-gray-500 font-medium">
                  Sign in to your workspace
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5 login-anim">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#024BAB]" /> Email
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
                    autoComplete="email"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#024BAB]" /> Password
                  </label>
                  <div className="flex border-2 border-black no-nb bg-white rounded-lg overflow-hidden">
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                      placeholder="Your password"
                      className="flex-1 px-4 py-3 bg-white text-sm font-medium outline-none"
                      required
                      autoComplete="current-password"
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
                  className="w-full bg-[#024BAB] text-white py-3.5 text-sm font-bold border-2 border-black hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#0a0a0a] transition-all flex items-center justify-center gap-2 mt-2"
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

              <div className="mt-6 pt-6 border-t-2 border-black/10 text-center">
                <p className="text-xs text-gray-500">
                  New to NestGST?{" "}
                  <Link
                    to="/register"
                    onClick={() => setError("")}
                    className="font-bold text-[#024BAB] hover:underline transition-colors"
                  >
                    Create an account
                  </Link>
                </p>
                <PrivacyFooter />
              </div>
            </>
          ) : (
            <>
              <h2 className="font-display font-bold text-3xl text-black mb-1">
                Create account
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                Set up your NestGST workspace ·{" "}
                <Link
                  to="/login"
                  onClick={() => setError("")}
                  className="font-bold text-black underline hover:text-[#FA731C] transition-colors"
                >
                  Sign in
                </Link>
              </p>

              <form onSubmit={handleRegister} className="space-y-4 login-anim">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-[#024BAB]" /> Full Name
                    </label>
                    <input
                      type="text"
                      value={regForm.ownerName}
                      onChange={(e) =>
                        setRegForm((f) => ({ ...f, ownerName: e.target.value }))
                      }
                      placeholder="Rajesh Sharma"
                      className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-medium bg-white"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                      <Store className="w-3.5 h-3.5 text-[#024BAB]" /> Shop Name
                    </label>
                    <input
                      type="text"
                      value={regForm.companyName}
                      onChange={(e) =>
                        setRegForm((f) => ({ ...f, companyName: e.target.value }))
                      }
                      placeholder="Sharma Chai"
                      className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-medium bg-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#024BAB]" /> Mobile
                    </label>
                    <input
                      type="tel"
                      value={regForm.mobile}
                      onChange={(e) =>
                        setRegForm((f) => ({ ...f, mobile: e.target.value }))
                      }
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-medium bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                      Tax Mode
                    </label>
                    <select
                      value={regForm.gstType}
                      onChange={(e) =>
                        setRegForm((f) => ({ ...f, gstType: e.target.value }))
                      }
                      className="w-full px-3 py-2.5 border-2 border-black text-sm font-medium bg-white"
                    >
                      <option value="NON_GST">Non-GST</option>
                      <option value="REGULAR">Regular GST</option>
                      <option value="COMPOSITION">Composition</option>
                      <option value="EXEMPT">Exempt</option>
                    </select>
                  </div>
                </div>

                {isGstRequired && (
                  <div>
                    <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                      GSTIN
                    </label>
                    <input
                      type="text"
                      value={regForm.gstin}
                      onChange={(e) =>
                        setRegForm((f) => ({
                          ...f,
                          gstin: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="27AABCU9603R1ZX"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-medium bg-white uppercase"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#024BAB]" /> Email
                  </label>
                  <input
                    type="email"
                    value={regForm.email}
                    onChange={(e) =>
                      setRegForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 border-2 border-black text-sm font-medium bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#024BAB]" /> Password
                  </label>
                  <div className="flex border-2 border-black no-nb bg-white rounded-lg overflow-hidden">
                    <input
                      type={showRegPw ? "text" : "password"}
                      value={regForm.password}
                      onChange={(e) =>
                        setRegForm((f) => ({ ...f, password: e.target.value }))
                      }
                      placeholder="Create a strong password"
                      minLength={6}
                      className="flex-1 px-3.5 py-2.5 bg-white text-sm font-medium outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPw(!showRegPw)}
                      className="px-3 border-l-2 border-black hover:bg-gray-50 transition-colors"
                    >
                      {showRegPw ? (
                        <EyeOff className="w-4 h-4 text-black" />
                      ) : (
                        <Eye className="w-4 h-4 text-black" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs text-gray-600">
                  <input type="checkbox" required className="mt-0.5 accent-[#024BAB]" />
                  <span>
                    I agree to the{" "}
                    <a
                      href="https://www.pixelatenest.com/legal/terms-of-service.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#024BAB] hover:underline"
                    >
                      Terms of Service
                    </a>{" "}
                    and{" "}
                    <a
                      href="https://www.pixelatenest.com/legal/privacy-policy.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#024BAB] hover:underline"
                    >
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#024BAB] text-white py-3.5 text-sm font-bold border-2 border-black hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#0a0a0a] transition-all flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    "Creating account..."
                  ) : (
                    <>
                      Create Account <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <PrivacyFooter />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
