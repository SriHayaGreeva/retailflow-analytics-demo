import React, { useMemo } from "react";
import { SectionCard } from "@/components/SacKpi";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

export default function CombinedTrendChart({ scorecards, salesPlans }) {
  const data = useMemo(() => {
    const byPeriod = {};
    (scorecards || []).forEach((s) => {
      const p = s.period || "—";
      if (!byPeriod[p]) byPeriod[p] = { period: p, sales: 0, target: 0, forecast: 0 };
      byPeriod[p].sales += s.sales_amount || 0;
      byPeriod[p].target += s.sales_target || 0;
    });
    (salesPlans || []).forEach((p) => {
      const key = p.plan_period || "—";
      if (!byPeriod[key]) byPeriod[key] = { period: key, sales: 0, target: 0, forecast: 0 };
      byPeriod[key].forecast += p.forecast_value || 0;
    });
    return Object.values(byPeriod).sort((a, b) => a.period.localeCompare(b.period));
  }, [scorecards, salesPlans]);

  return (
    <SectionCard title="Combined Performance Trend" subtitle="Actual sales vs target vs forecast by period (AED)" className="lg:col-span-2">
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => (v >= 1e6 ? (v / 1e6).toFixed(0) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : v)} />
          <Tooltip formatter={(v) => "AED " + v.toLocaleString()} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="sales" name="Actual Sales" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} barSize={28} />
          <Bar dataKey="target" name="Target" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} barSize={28} />
          <Line type="monotone" dataKey="forecast" name="Forecast" stroke="hsl(var(--chart-4))" strokeWidth={2.5} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}