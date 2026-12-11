import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  FileText,
  Briefcase,
  Target,
  Map,
  Settings,
  LogOut,
  Menu,
  X,
  Compass,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "My Profile", icon: User },
  { to: "/resume", label: "Resume Analysis", icon: FileText },
  { to: "/careers", label: "Career Recommendations", icon: Briefcase },
  { to: "/skill-gap", label: "Skill Gap Analysis", icon: Target },
  { to: "/roadmap", label: "Learning Roadmap", icon: Map },
];

export function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-[#4F8CFF]/15 text-[#4F8CFF] border border-[#4F8CFF]/30"
        : "text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161F2B] border border-transparent"
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#111821] border-r border-[#273444]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#273444]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#4F8CFF] flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-[#0D1117]" strokeWidth={2.4} />
          </div>
          <span className="text-base font-semibold tracking-tight text-[#F1F5F9]">
            CareerPath AI
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="md:hidden text-[#94A3B8] hover:text-[#F1F5F9]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#273444] space-y-1">
        {user && (
          <div className="px-3 py-2 mb-1">
            <p className="text-xs font-medium text-[#F1F5F9] truncate">{user.full_name}</p>
            <p className="text-xs text-[#94A3B8] truncate">{user.email}</p>
          </div>
        )}
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className={navLinkClass}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </NavLink>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161F2B] transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#F1F5F9] flex">
      {/* Desktop fixed left sidebar */}
      <aside className="hidden md:block w-64 fixed inset-y-0 left-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile collapsible navigation drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="md:hidden h-14 px-4 bg-[#111821] border-b border-[#273444] flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#4F8CFF] flex items-center justify-center">
              <Compass className="w-4 h-4 text-[#0D1117]" strokeWidth={2.4} />
            </div>
            <span className="text-sm font-semibold text-[#F1F5F9]">CareerPath AI</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161F2B]"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
