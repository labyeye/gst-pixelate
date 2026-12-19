"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Receipt,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Mail,
  Phone,
  CreditCard,
  Building2,
  Users,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { authAPI, tenantAPI } from "@/lib/api";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    id: "STARTER",
    name: "Starter",
    price: "₹999",
    period: "/month",
    desc: "Perfect for small businesses",
    color: "#047857",
    features: [
      "5 Users",
      "1 Branch",
      "1,000 Invoices/mo",
      "GST + Accounting + Inventory",
    ],
  },
  {
    id: "GROWTH",
    name: "Growth",
    price: "₹2,499",
    period: "/month",
    desc: "For growing businesses",
    color: "#F97316",
    badge: "Popular",
    features: [
      "25 Users",
      "5 Branches",
      "Unlimited Invoices",
      "CRM + Approvals + Advanced Reports",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "Unlimited scale",
    color: "#6366F1",
    features: [
      "Unlimited Users & Branches",
      "API Access",
      "Custom Integrations",
      "Dedicated Support",
    ],
  },
];

const STEPS = [
  { id: 1, label: "Verify Email", icon: Mail },
  { id: 2, label: "Verify Mobile", icon: Phone },
  { id: 3, label: "Choose Plan", icon: CreditCard },
  { id: 4, label: "Setup", icon: Building2 },
  { id: 5, label: "Invite Team", icon: Users },
];

function OnboardingContent() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";
  const [step, setStep] = useState(1);
  const [emailOTP, setEmailOTP] = useState("");
  const [mobileOTP, setMobileOTP] = useState("");
  const [mobile, setMobile] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("GROWTH");
  const [inviteEmails, setInviteEmails] = useState(["", ""]);
  const [loading, setLoading] = useState(false);

  const nextStep = () => setStep((s) => Math.min(s + 1, 5));
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const verifyEmail = async () => {
    setLoading(true);
    try {
      await authAPI.verifyOTP({ email, code: emailOTP, type: "EMAIL_VERIFY" });
      toast.success("Email verified!");
      nextStep();
    } catch {
      toast.error("Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyMobile = async () => {
    setLoading(true);
    try {
      await authAPI.verifyOTP({
        mobile,
        code: mobileOTP,
        type: "MOBILE_VERIFY",
      });
      toast.success("Mobile verified!");
      nextStep();
    } catch {
      toast.error("Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const completeSetup = async () => {
    setLoading(true);
    try {
      await tenantAPI.completeOnboarding();
      toast.success("Workspace created!");
      nextStep();
    } catch {
      nextStep();
    } finally {
      setLoading(false);
    }
  };

  const finish = () => {
    toast.success("Welcome to NestGST!");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-[#F0FDF4] flex flex-col items-center justify-center p-6">
      {/* Logo */}
      <div className="flex items-center gap-2 mb-8">
        <div className="w-10 h-10 bg-[#047857] border-2 border-black nb-shadow flex items-center justify-center">
          <Receipt className="w-5 h-5 text-white" />
        </div>
        <span className="font-display font-black text-xl text-black">
          NestGST
        </span>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-0 mb-8 border-2 border-black nb-shadow bg-white">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const done = step > s.id;
          const active = step === s.id;
          return (
            <div key={s.id} className="flex items-center">
              <div
                className={cn(
                  "flex items-center gap-2 px-4 py-3 border-r-2 border-black text-xs font-black uppercase",
                  done && "bg-[#047857] text-white",
                  active && "bg-[#FFD60A] text-black",
                  !done && !active && "bg-white text-gray-400",
                )}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
                <span className="hidden sm:block">{s.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="w-full max-w-lg border-2 border-black bg-white nb-shadow-lg animate-fade-in">
        <div className="h-2 bg-[#047857] border-b-2 border-black" />

        <div className="p-8">
          {/* Step 1: Email OTP */}
          {step === 1 && (
            <div>
              <Mail className="w-10 h-10 text-[#047857] mb-4 border-2 border-black p-2 nb-shadow-sm" />
              <h2 className="text-2xl font-display font-black mb-2">
                Verify your email
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                We sent a 6-digit OTP to <strong>{email}</strong>
              </p>
              <div className="mb-4">
                <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                  Enter OTP
                </label>
                <input
                  value={emailOTP}
                  onChange={(e) =>
                    setEmailOTP(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  maxLength={6}
                  className="w-full px-3 py-3 border-2 border-black text-2xl font-mono text-center tracking-[0.5em] nb-shadow-sm focus:outline-none focus:border-[#047857]"
                />
              </div>
              <button
                onClick={verifyEmail}
                disabled={emailOTP.length < 6 || loading}
                className="w-full py-3 bg-[#047857] text-white font-black uppercase nb-btn disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify Email"}
              </button>
              <p className="text-xs text-center mt-3 text-muted-foreground">
                Didn&apos;t receive?{" "}
                <button className="font-bold text-[#047857] hover:underline">
                  Resend OTP
                </button>
              </p>
            </div>
          )}

          {/* Step 2: Mobile OTP */}
          {step === 2 && (
            <div>
              <Phone className="w-10 h-10 text-[#F97316] mb-4 border-2 border-black p-2 nb-shadow-sm" />
              <h2 className="text-2xl font-display font-black mb-2">
                Verify your mobile
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Enter your mobile number to receive OTP
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    value={mobile}
                    onChange={(e) =>
                      setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 border-2 border-black font-medium nb-shadow-sm focus:outline-none focus:border-[#047857]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider mb-1.5">
                    Enter OTP
                  </label>
                  <input
                    value={mobileOTP}
                    onChange={(e) =>
                      setMobileOTP(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="000000"
                    maxLength={6}
                    className="w-full px-3 py-3 border-2 border-black text-2xl font-mono text-center tracking-[0.5em] nb-shadow-sm focus:outline-none focus:border-[#047857]"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={prevStep}
                  className="px-4 py-3 border-2 border-black font-bold nb-btn flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={verifyMobile}
                  disabled={loading || mobileOTP.length < 6}
                  className="flex-1 py-3 bg-[#047857] text-white font-black uppercase nb-btn disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify Mobile"}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Plan Selection */}
          {step === 3 && (
            <div>
              <CreditCard className="w-10 h-10 text-[#6366F1] mb-4 border-2 border-black p-2 nb-shadow-sm" />
              <h2 className="text-2xl font-display font-black mb-2">
                Choose your plan
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                14-day free trial · No credit card required
              </p>

              <div className="space-y-3 mb-6">
                {PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan.id)}
                    className={cn(
                      "border-2 border-black p-4 cursor-pointer transition-all",
                      selectedPlan === plan.id
                        ? "nb-shadow-lg -translate-x-1 -translate-y-1"
                        : "nb-shadow hover:-translate-x-0.5 hover:-translate-y-0.5",
                    )}
                    style={{
                      borderColor:
                        selectedPlan === plan.id ? plan.color : "black",
                    }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-black text-lg">
                            {plan.name}
                          </span>
                          {plan.badge && (
                            <span className="text-xs font-black px-1.5 py-0.5 bg-[#F97316] text-white border border-black">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {plan.desc}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className="font-display font-black text-xl"
                          style={{ color: plan.color }}
                        >
                          {plan.price}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {plan.period}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {plan.features.map((f) => (
                        <span
                          key={f}
                          className="text-xs bg-gray-100 border border-black px-2 py-0.5 font-medium"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                    {selectedPlan === plan.id && (
                      <div
                        className="flex items-center gap-1.5 mt-2"
                        style={{ color: plan.color }}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs font-black">Selected</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={prevStep}
                  className="px-4 py-3 border-2 border-black font-bold nb-btn flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={nextStep}
                  className="flex-1 py-3 bg-[#047857] text-white font-black uppercase nb-btn flex items-center justify-center gap-2"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Create Workspace */}
          {step === 4 && (
            <div>
              <Building2 className="w-10 h-10 text-[#047857] mb-4 border-2 border-black p-2 nb-shadow-sm" />
              <h2 className="text-2xl font-display font-black mb-2">
                Creating your workspace
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                We&apos;re setting up everything for you.
              </p>

              <div className="space-y-3 mb-6">
                {[
                  { label: "Company Profile", done: true },
                  { label: "Default Branch (Head Office)", done: true },
                  { label: "Admin User Account", done: true },
                  { label: "Chart of Accounts", done: true },
                  {
                    label: "Default Tax Rates (GST 5%, 12%, 18%, 28%)",
                    done: true,
                  },
                  { label: "Financial Year 2024-25", done: true },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-3 p-3 border-2 border-black nb-shadow-sm bg-[#F0FDF4]"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#047857]" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={prevStep}
                  className="px-4 py-3 border-2 border-black font-bold nb-btn flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={completeSetup}
                  disabled={loading}
                  className="flex-1 py-3 bg-[#047857] text-white font-black uppercase nb-btn flex items-center justify-center gap-2"
                >
                  {loading ? (
                    "Setting up..."
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Launch Workspace
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Step 5: Invite Team */}
          {step === 5 && (
            <div>
              <Users className="w-10 h-10 text-[#F97316] mb-4 border-2 border-black p-2 nb-shadow-sm" />
              <h2 className="text-2xl font-display font-black mb-2">
                Invite team members
              </h2>
              <p className="text-sm text-muted-foreground mb-6">
                Add colleagues to your workspace (optional)
              </p>

              <div className="space-y-3 mb-6">
                {inviteEmails.map((em, i) => (
                  <input
                    key={i}
                    type="email"
                    value={em}
                    onChange={(e) =>
                      setInviteEmails((prev) =>
                        prev.map((v, j) => (j === i ? e.target.value : v)),
                      )
                    }
                    placeholder={`colleague${i + 1}@company.com`}
                    className="w-full px-3 py-2.5 border-2 border-black nb-shadow-sm focus:outline-none focus:border-[#047857] text-sm font-medium"
                  />
                ))}
                <button
                  onClick={() => setInviteEmails((p) => [...p, ""])}
                  className="text-xs font-bold text-[#047857] hover:underline"
                >
                  + Add another
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={finish}
                  className="px-4 py-3 border-2 border-black font-bold nb-btn text-sm"
                >
                  Skip for now
                </button>
                <button
                  onClick={finish}
                  className="flex-1 py-3 bg-[#047857] text-white font-black uppercase nb-btn flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Go to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F0FDF4] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#047857] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
