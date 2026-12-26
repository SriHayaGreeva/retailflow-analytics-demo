import React, { useMemo } from "react";
import { SectionCard } from "@/components/SacKpi";
import { AlertTriangle, AlertCircle, CheckCircle2 } from "lucide-react";

export default function ExecAlerts({ inventory, budgets, consolidations, decisions }) {
  const alerts = useMemo(() => {
    const list = [];
    (inventory || []).forEach((i) => {
      if (i.stock_status === "out_of_stock") list.push({ sev: "critical", icon: AlertCircle, text: `${i.material_name} out of stock at ${i.store_name}`, module: "Inventory" });
      else if (i.stock_status === "low_stock") list.push({ sev: "warning", icon: AlertTriangle, text: `${i.material_name} low stock at ${i.store_name}`, module: "Inventory" });
    });
    (budgets || []).forEach((b) => {
      if (b.availability_control === "exceeded" || b.availability_control === "blocked") list.push({ sev: "critical", icon: AlertCircle, text: `Fund center ${b.fund_center} ${b.availability_control}`, module: "Budget" });
      else if (b.availability_control === "warning") list.push({ sev: "warning", icon: AlertTriangle, text: `Fund center ${b.fund_center} at warning level`, module: "Budget" });
    });
    (consolidations || []).filter((c) => c.status === "open" || c.status === "in_review").slice(0, 3).forEach((c) => {
      list.push({ sev: "warning", icon: AlertTriangle, text: `Consolidation ${c.entry_number} — ${c.status.replace(/_/g, " ")}`, module: "Group Reporting" });
    });
    (decisions || []).filter((d) => d.decision_outcome === "pending" && d.priority === "critical").slice(0, 3).forEach((d) => {
      list.push({ sev: "critical", icon: AlertCircle, text: `Decision ${d.report_number}: ${d.title}`, module: "Decisions" });
    });
    return list.sort((a, b) => (a.sev === "critical" ? -1 : 1)).slice(0, 12);
  }, [inventory, budgets, consolidations, decisions]);

  const sevColor = { critical: "text-destructive", warning: "text-accent", ok: "text-chart-2" };

  return (
    <SectionCard title="Live Exceptions & Alerts" subtitle="Auto-generated from current data">
      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <CheckCircle2 className="h-5 w-5 text-chart-2" /> No active exceptions — all modules operating normally.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {alerts.map((a, i) => {
            const Icon = a.icon;
            return (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${sevColor[a.sev]}`} />
                <span className="text-foreground flex-1">{a.text}</span>
                <span className="text-xs text-muted-foreground shrink-0">{a.module}</span>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}