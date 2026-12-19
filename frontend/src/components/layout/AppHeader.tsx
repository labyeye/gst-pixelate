import { Menu, Bell } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface AppHeaderProps {
  title: string;
  onMenuOpen: () => void;
}

export function AppHeader({ title, onMenuOpen }: AppHeaderProps) {
  const { user, tenant } = useAuth();

  return (
    <header className=" h-14 bg-white border-b-2 border-black flex items-center px-4 gap-3 shrink-0">
      <button
        onClick={onMenuOpen}
        className="lg:hidden p-1.5 border-2 border-black hover:bg-[#024BAB]/10 transition-colors"
      >
        <Menu className="w-4 h-4" />
      </button>

      <div className="flex-1 min-w-0">
      </div>

      <button className="p-1.5 border-2 border-transparent hover:border-black hover:bg-[#024BAB]/10 transition-colors relative">
        <Bell className="w-4 h-4" />
      </button>

      {user && (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#024BAB] border-2 border-black text-white flex items-center justify-center text-xs font-bold shrink-0">
            {user.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <span className="text-xs font-semibold text-black hidden sm:block truncate max-w-[100px]">
            {user.name}
          </span>
        </div>
      )}
    </header>
  );
}
