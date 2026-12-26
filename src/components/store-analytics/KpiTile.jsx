import React from "react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line } from "recharts";

/* KPI tile with embedded sparkline trend */
export default function KpiTile({ label, value, unit, sub, trend, trendDir, icon: Icon, accent = "primary", spark = [] }) {
  const accentMap = {
    primary: "text-primary",
    accent: "text-accent",
    green: "text-chart-2",
    red: "text-destructive",
    purple: "text-chart-4",
    teal: "text-chart-5",
  };
  const sparkColor = {
    primary: "hsl(var(--chart-1))",
    accent: "hsl(var(--chart-3))",
    green: "hsl(var(--chart-2))",
    red: "hsl(var(--chart-6))",
    purple: "hsl(var(--chart-4))",
    teal: "hsl(var(--chart-5))",
  };
  return (
    <div className="sac-tile bg-card rounded-lg p-4 animate-fade-in flex flex-col">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4", accentMap[accent])} />}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="sac-kpi-num text-2xl font-semibold text-foreground">{value}</span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between">
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
        {trend !== undefined && (
          <span className={cn("text-xs font-medium flex items-center gap-0.5", trendDir === "up" ? "text-chart-2" : "text-destructive")}>
            {trendDir === "up" ? "▲" : "▼"} {trend}
          </span>
        )}
      </div>
      {spark.length > 1 && (
        <div className="mt-2 h-8 -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={spark}>
              <Line type="monotone" dataKey="v" stroke={sparkColor[accent]} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}