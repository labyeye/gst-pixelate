"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Receipt,
  LayoutDashboard,
  Users,
  CreditCard,
  BarChart3,
  Headphones,
  Settings,
  Shield,
  Menu,
  X,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/tenants", label: "Companies", icon: Users },
  { href: "/admin/billing", label: "Billing & Plans", icon: CreditCard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/support", label: "Support", icon: Headphones },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed top-0 left-0 h-full w-60 bg-[#1a1a2e] border-r-2 border-black z-50 flex flex-col transition-transform duration-200",
          "lg:translate-x-0 lg:static lg:z-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b-2 border-white/10">
          <div className="w-8 h-8 bg-[#047857] border-2 border-white/20 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-display font-black text-white text-base leading-none">
              NestGST
            </p>
            <p className="text-[10px] text-white/50 font-bold uppercase tracking-wider">
              Super Admin
            </p>
          </div>
        </div>

        <nav className="flex-1 py-4 px-2 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2.5 text-sm font-bold transition-colors",
                  active
                    ? "bg-[#047857] text-white border-2 border-white/20"
                    : "text-white/70 hover:text-white hover:bg-white/10",
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t-2 border-white/10">
          <p className="text-xs text-white/40 font-bold">
            NestGST Platform v1.0
          </p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-white border-b-2 border-black flex items-center px-4 gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden w-8 h-8 border-2 border-black flex items-center justify-center"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 px-3 py-1.5 border-2 border-[#047857] bg-[#F0FDF4]">
            <Shield className="w-3.5 h-3.5 text-[#047857]" />
            <span className="text-xs font-black text-[#047857]">
              SUPER ADMIN
            </span>
          </div>
          <button className="relative w-8 h-8 border-2 border-black flex items-center justify-center">
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#EF4444] border border-white text-white text-[9px] font-black flex items-center justify-center">
              5
            </span>
          </button>
          <div className="w-8 h-8 bg-[#047857] border-2 border-black flex items-center justify-center text-white text-xs font-black">
            SA
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6 nb-scroll">
          {children}
        </main>
      </div>
    </div>
  );
}
