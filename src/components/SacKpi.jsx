import React from "react";
import { cn } from "@/lib/utils";

export default function KpiTile({ label, value, unit, trend, trendDir, icon: Icon, accent = "primary" }) {
  const accentMap = {
    primary: "text-primary",
    accent: "text-accent",
    green: "text-chart-2",
    red: "text-destructive",
    purple: "text-chart-4",
  };
  return (
    <div className="sac-tile bg-card rounded-lg p-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4", accentMap[accent])} />}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="sac-kpi-num text-3xl font-semibold text-foreground">{value}</span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      {trend !== undefined && (
        <div className={cn("mt-2 flex items-center gap-1 text-xs font-medium", trendDir === "up" ? "text-chart-2" : "text-destructive")}>
          {trendDir === "up" ? "▲" : "▼"} {trend}
        </div>
      )}
    </div>
  );
}

export function SectionCard({ title, subtitle, action, children, className }) {
  return (
    <div className={cn("sac-tile bg-card rounded-lg p-5 animate-fade-in", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between">
          <div>
            {title && <h3 className="text-sm font-semibold text-foreground">{title}</h3>}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    open: "bg-blue-50 text-blue-700 border-blue-200",
    in_review: "bg-amber-50 text-amber-700 border-amber-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    in_approval: "bg-amber-50 text-amber-700 border-amber-200",
    posted: "bg-emerald-50 text-emerald-700 border-emerald-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    eliminated: "bg-emerald-50 text-emerald-700 border-emerald-200",
    consumed: "bg-slate-100 text-slate-700 border-slate-200",
    closed: "bg-slate-100 text-slate-600 border-slate-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    withdrawn: "bg-slate-100 text-slate-600 border-slate-200",
    delegated: "bg-purple-50 text-purple-700 border-purple-200",
    available: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    exceeded: "bg-red-50 text-red-700 border-red-200",
    blocked: "bg-red-50 text-red-700 border-red-200",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    suspended: "bg-red-50 text-red-700 border-red-200",
    invited: "bg-blue-50 text-blue-700 border-blue-200",
    draft: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium capitalize", map[status] || "bg-slate-100 text-slate-600 border-slate-200")}>
      {status?.replace(/_/g, " ")}
    </span>
  );
}