import React, { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { ROLES, canManagePlatform } from "@/lib/auth";
import {
  LayoutDashboard, Layers, Wallet, ShieldCheck, Boxes, CalendarClock, FileBarChart2, Store, UploadCloud, Activity, Gauge, Warehouse, PackageSearch, Calculator, Cloud, Search,
  Menu, X, LogOut, Building2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";

const FULL_ACCESS = ["super_admin", "admin", "executive"];
const EXEC_PLUS_REGIONAL = [...FULL_ACCESS, "regional_manager"];

const NAV = [
  { to: "/", label: "Executive Summary", icon: LayoutDashboard, end: true },
  { to: "/executive-dashboard", label: "Executive Dashboard", icon: Activity, roles: EXEC_PLUS_REGIONAL },
  { to: "/group-reporting", label: "Group Reporting", icon: Layers, roles: FULL_ACCESS },
  { to: "/fund-management", label: "Fund Management", icon: Wallet, roles: FULL_ACCESS },
  { to: "/store-inventory", label: "Stock & Inventory", icon: Boxes },
  { to: "/sales-op-planning", label: "Sales & Op Planning", icon: CalendarClock },
  { to: "/forecast-variance", label: "Forecast Variance", icon: Gauge },
  { to: "/decision-reports", label: "Decision Reports", icon: FileBarChart2, roles: EXEC_PLUS_REGIONAL },
  { to: "/report-builder", label: "Query & Report Builder", icon: Search },
  { to: "/store-analytics", label: "Store Analytics", icon: Store },
  { to: "/warehouse-operations", label: "Warehouse Operations", icon: Warehouse },
  { to: "/article-master", label: "Article Master", icon: PackageSearch, roles: EXEC_PLUS_REGIONAL },
  { to: "/financial-summary", label: "Financial Summary", icon: Calculator, roles: FULL_ACCESS },
  { to: "/sap-integration", label: "SAP Integration", icon: Cloud, roles: ["super_admin", "admin"] },
  { to: "/data-import", label: "Bulk Data Import", icon: UploadCloud, platformOnly: true },
  { to: "/user-access", label: "Platform & Access Control", icon: ShieldCheck, platformOnly: true },
];

export default function SacLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const role = user?.role ? ROLES[user.role] : null;

  const navItems = NAV.filter((n) => {
    if (n.platformOnly && !canManagePlatform(user)) return false;
    if (n.roles && !n.roles.includes(user?.role)) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-sidebar text-sidebar-foreground flex flex-col transition-transform lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center gap-2 px-5 h-16 border-b border-sidebar-border">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight text-white">LAHAYA Analytics</div>
            <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/70">FMCG Retail Group</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-white"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-white">
              {user?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium text-white">{user?.full_name || "User"}</div>
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: role?.color }} />
                <span className="text-[10px] text-sidebar-foreground/70">{role?.label}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => logout(true)}
            className="mt-3 flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs text-sidebar-foreground hover:bg-sidebar-accent hover:text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="sac-shellbar sticky top-0 z-20 flex items-center gap-3 px-4 h-14 lg:px-8 text-white">
          <button className="lg:hidden" onClick={() => setOpen(!open)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="text-sm font-medium">S/4HANA 2022 · SAP Analytics Cloud</span>
          <span className="ml-auto flex items-center gap-3">
            {role && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: role.color }} />
                {role.label}
              </span>
            )}
            <span className="text-[11px] text-white/60">90 Stores · 4 Warehouses · FY 2026</span>
          </span>
        </header>
        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}