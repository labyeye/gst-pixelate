import { useLocation, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Users,
  BarChart3,
  Settings,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShoppingCart,
  Receipt,
  FileSpreadsheet,
  Package,
  ClipboardList,
  Zap,
  Wallet,
  Banknote,
  FileCheck2,
} from "lucide-react";
import { useState } from "react";
import nestgstLogoNoBg from "@/assets/NestGSTLogoNoBG.png";
import nestgstSmallBg from "@/assets/NestGSTSmallLogowithBG.png";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}
interface NavGroup {
  label: string;
  items: NavItem[];
}

const getNavGroups = (isGstEnabled: boolean): NavGroup[] => [
  {
    label: "Overview",
    items: [{ title: "Dashboard", href: "/", icon: LayoutDashboard }],
  },
  {
    label: "Sales & Billing",
    items: [
      { title: "Fast POS", href: "/pos", icon: Zap },
      { title: "Invoices & Bills", href: "/invoices", icon: FileText },
      { title: "Quotes & Challans", href: "/quotes", icon: FileCheck2 },
    ],
  },
  {
    label: "Money & Khata",
    items: [
      { title: "Payments & Khata", href: "/payments", icon: Wallet },
      { title: "Expenses", href: "/expenses", icon: Banknote },
    ],
  },
  {
    label: "Purchase",
    items: [
      {
        title: "Purchase Orders",
        href: "/purchase-orders",
        icon: ClipboardList,
      },
      { title: "Purchase Bills", href: "/purchase", icon: ShoppingCart },
      { title: "Vendors", href: "/vendors", icon: Receipt },
    ],
  },
  {
    label: "Inventory",
    items: [{ title: "Products & Stock", href: "/inventory", icon: Package }],
  },
  {
    label: "Parties",
    items: [{ title: "Customers", href: "/customers", icon: Users }],
  },
  {
    label: "GST & Compliance",
    items: [
      {
        title: "GST Returns",
        href: "/gst-returns",
        icon: FileSpreadsheet,
        badge: isGstEnabled ? undefined : "N/A",
      },
    ],
  },
  {
    label: "Tally ERP",
    items: [{ title: "Tally Sync", href: "/tally", icon: RefreshCw }],
  },
  {
    label: "Reports",
    items: [{ title: "Reports", href: "/reports", icon: BarChart3 }],
  },
  {
    label: "Account",
    items: [
      { title: "Team & Users", href: "/users", icon: Users },
      { title: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

interface AppSidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export function AppSidebar({ mobileOpen, onClose }: AppSidebarProps) {
  const { user, tenant, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!user) return null;

  const isGstEnabled = !["NON_GST", "UNREGISTERED", "COMPOSITION", "EXEMPT"].includes(
    tenant?.gstType || "REGULAR",
  );
  const NAV_GROUPS = getNavGroups(isGstEnabled);

  return (
    <aside
      className={cn(
        "h-screen bg-white border-r-2 border-black flex flex-col transition-all duration-300 ease-out z-50 shrink-0",
        "fixed inset-y-0 left-0 lg:sticky lg:top-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        collapsed ? "lg:w-16" : "w-60",
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "h-16 flex items-center border-b-2 border-black shrink-0",
          collapsed ? "lg:justify-center lg:px-2 px-4 gap-3" : "px-4 gap-3",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2",
            collapsed && "lg:justify-center",
          )}
        >
          {collapsed ? (
            <img
              src={nestgstSmallBg}
              alt="NestGST"
              className="w-9 h-9 object-contain border-2 border-black shrink-0"
            />
          ) : (
            <img
              src={nestgstLogoNoBg}
              alt="NestGST"
              className="h-10 w-auto object-contain"
            />
          )}
        </div>
        <button
          onClick={onClose}
          className="ml-auto lg:hidden p-1 hover:bg-[#024BAB]/20 border border-transparent hover:border-black transition-colors"
        >
          <X className="w-4 h-4 text-black" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 overflow-y-auto space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = location.pathname === item.href;
                const isTally = group.label === "Tally ERP";
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    title={collapsed ? item.title : undefined}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 text-sm font-semibold transition-all duration-100 border-2",
                      active && isTally
                        ? "border-2 bg-[#FA731C] border-black text-white"
                        : active
                          ? "border-2 bg-[#024BAB] border-black text-white"
                          : isTally
                            ? "border-transparent text-black hover:bg-[#FA731C]/10 hover:border-[#FA731C]/60"
                            : "border-transparent text-black hover:bg-[#024BAB]/10 hover:border-black",
                      collapsed && "lg:justify-center lg:px-0",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "w-[18px] h-[18px] shrink-0",
                        isTally && !active && "text-[#FA731C]",
                      )}
                    />
                    <span className={cn(collapsed && "lg:hidden")}>
                      {item.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div
        className={cn(
          "border-t-2 border-black px-3 py-3 shrink-0",
          collapsed && "lg:hidden",
        )}
      >
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 bg-[#024BAB] border-2 border-black text-white flex items-center justify-center text-xs font-bold shrink-0">
            {user.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-black truncate">{user.name}</p>
            <p className="text-[10px] text-muted-foreground truncate capitalize">
              {user.role?.replace(/_/g, " ")}
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-xs font-semibold text-black hover:text-red-600 transition-colors w-full py-1"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="hidden lg:flex absolute -right-4 top-20 w-7 h-7 bg-[#024BAB] border-2 border-black items-center justify-center hover:bg-[#013a87] transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="w-3.5 h-3.5 text-white" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 text-white" />
        )}
      </button>
    </aside>
  );
}
