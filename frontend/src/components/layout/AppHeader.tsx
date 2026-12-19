import { Menu, Bell, Search, Crown } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface AppHeaderProps {
  title: string;
  onMenuOpen: () => void;
}

export function AppHeader({ title, onMenuOpen }: AppHeaderProps) {
  const { user, tenant } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/invoices?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="h-16 bg-white border-b-2 border-black flex items-center px-4 sm:px-6 gap-3 shrink-0">
      <button
        onClick={onMenuOpen}
        className="lg:hidden p-2 border-2 border-black hover:bg-[#024BAB]/10 transition-colors"
      >
        <Menu className="w-4 h-4" />
      </button>

      <div className="flex-1 min-w-0">
        <h1 className="text-lg sm:text-xl text-black truncate">{title}</h1>
      </div>

      {/* Search bar matching NestHR */}
      <form onSubmit={handleSearch} className="hidden md:flex items-center">
        <div className="flex items-center border-2 border-black bg-white px-3 py-1.5 w-60 no-nb rounded-lg">
          <Search className="w-4 h-4 text-gray-500 mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="w-full text-sm bg-transparent outline-none"
          />
        </div>
      </form>

      <button
        type="button"
        onClick={() => navigate("/inventory")}
        title="Alerts & Stock"
        className="p-2 border-2 border-black bg-white hover:bg-[#EFF5FF] transition-colors relative"
      >
        <Bell className="w-4 h-4" />
      </button>

      {user && (
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="flex items-center gap-2 border-2 border-black bg-white px-2.5 py-1 hover:bg-[#EFF5FF] transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-[#024BAB] border-2 border-black text-white flex items-center justify-center text-xs shrink-0">
            {user.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <span className="text-xs text-black hidden sm:block truncate max-w-[110px]">
            {user.name?.toUpperCase()}
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 border-2 border-black rounded-full px-2 py-0.5 text-[10px] uppercase bg-white">
            <Crown className="w-3 h-3 text-[#FA731C]" />
            {tenant?.plan || "MICRO_1L"}
          </span>
          <span className="hidden xl:inline-flex border-2 border-black rounded-full px-2 py-0.5 text-[10px] uppercase bg-[#00C48C] text-black">
            {tenant?.gstType || "NON_GST"}
          </span>
        </button>
      )}
    </header>
  );
}
