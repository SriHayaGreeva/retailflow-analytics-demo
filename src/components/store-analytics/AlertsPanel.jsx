import React, { useMemo } from "react";
import { SectionCard } from "@/components/SacKpi";
import { AlertTriangle, PackageX, TrendingDown, CheckCircle2 } from "lucide-react";

/* Aggregated alerts & exceptions for the selected store */
export default function AlertsPanel({ latest, storeInv, storePlans }) {
  const alerts = useMemo(() => {
    const list = [];
    if (latest) {
      const attain = latest.sales_target ? Math.round((latest.sales_amount / latest.sales_target) * 100) : 0;
      if (attain < 85) list.push({ sev: "high", icon: TrendingDown, title: "Sales below target", detail: `${attain}% of target — $${(latest.sales_target - latest.sales_amount).toLocaleString()} gap` });
      if ((latest.shrinkage_pct || 0) > 1.5) list.push({ sev: "medium", icon: AlertTriangle, title: "Shrinkage above threshold", detail: `${latest.shrinkage_pct.toFixed(2)}% (limit 1.5%)` });
      if ((latest.nps_score || 0) < 30) list.push({ sev: "medium", icon: AlertTriangle, title: "Low customer satisfaction", detail: `NPS ${latest.nps_score} — below 30` });
      if ((latest.conversion_rate || 0) < 25) list.push({ sev: "low", icon: TrendingDown, title: "Conversion below benchmark", detail: `${latest.conversion_rate.toFixed(1)}% (bench 25%)` });
    }
    const outs = storeInv.filter((i) => i.stock_status === "out_of_stock");
    const lows = storeInv.filter((i) => i.stock_status === "low_stock");
    if (outs.length) list.push({ sev: "critical", icon: PackageX, title: `${outs.length} stock-out(s)`, detail: outs.slice(0, 3).map((i) => i.material_name).join(", ") + (outs.length > 3 ? ` +${outs.length - 3}` : "") });
    if (lows.length) list.push({ sev: "high", icon: AlertTriangle, title: `${lows.length} SKU(s) below reorder point`, detail: lows.slice(0, 3).map((i) => i.material_name).join(", ") + (lows.length > 3 ? ` +${lows.length - 3}` : "") });
    const overF = storePlans.filter((p) => p.actual_sales > 0 && p.actual_sales > p.sales_forecast * 1.15);
    const underF = storePlans.filter((p) => p.actual_sales > 0 && p.actual_sales < p.sales_forecast * 0.85);
    if (overF.length) list.push({ sev: "low", icon: TrendingDown, title: `${overF.length} category over-forecast`, detail: "Actuals exceeded forecast by >15%" });
    if (underF.length) list.push({ sev: "medium", icon: TrendingDown, title: `${underF.length} category under-forecast`, detail: "Actuals fell short of forecast by >15%" });
    return list;
  }, [latest, storeInv, storePlans]);

  const sevStyle = {
    critical: { wrap: "border-red-200 bg-red-50", icon: "text-destructive", badge: "Critical" },
    high: { wrap: "border-orange-200 bg-orange-50", icon: "text-accent", badge: "High" },
    medium: { wrap: "border-amber-200 bg-amber-50", icon: "text-chart-3", badge: "Medium" },
    low: { wrap: "border-blue-200 bg-blue-50", icon: "text-chart-1", badge: "Low" },
  };

  return (
    <SectionCard title="Alerts & Exceptions" subtitle={`${alerts.length} items requiring attention`}>
      {alerts.length === 0 ? (
        <div className="flex items-center gap-2 py-8 text-sm text-chart-2">
          <CheckCircle2 className="h-5 w-5" /> No exceptions — all metrics within thresholds.
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((a, i) => {
            const s = sevStyle[a.sev];
            const Icon = a.icon;
            return (
              <div key={i} className={`flex items-start gap-3 rounded border p-3 ${s.wrap}`}>
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${s.icon}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{a.title}</span>
                    <span className="text-xs font-medium text-muted-foreground shrink-0">{s.badge}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{a.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}