import React, { useMemo } from "react";
import { SectionCard } from "@/components/SacKpi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from "recharts";

const REGION_COLORS = {
  North: "hsl(var(--chart-1))",
  South: "hsl(var(--chart-2))",
  East: "hsl(var(--chart-5))",
  West: "hsl(var(--chart-3))",
  Central: "hsl(var(--chart-4))",
};

export default function RegionalPerformance({ scorecards }) {
  const data = useMemo(() => {
    const byRegion = {};
    (scorecards || []).forEach((s) => {
      const r = s.region || "Central";
      if (!byRegion[r]) byRegion[r] = { region: r, sales: 0, target: 0, attainment: 0 };
      byRegion[r].sales += s.sales_amount || 0;
      byRegion[r].target += s.sales_target || 0;
    });
    return Object.values(byRegion).map((r) => ({
      ...r,
      attainment: r.target > 0 ? Math.round((r.sales / r.target) * 100) : 0,
    })).sort((a, b) => b.sales - a.sales);
  }, [scorecards]);

  return (
    <SectionCard title="Regional Performance" subtitle="Sales by region with attainment %">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="region" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : v)} />
          <Tooltip formatter={(v) => "AED " + v.toLocaleString()} />
          <Bar dataKey="sales" name="Sales" radius={[4, 4, 0, 0]} barSize={36}>
            {data.map((entry, i) => (
              <Cell key={i} fill={REGION_COLORS[entry.region] || "hsl(var(--chart-1))"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {data.map((r) => (
          <div key={r.region} className="text-center">
            <p className="text-xs text-muted-foreground">{r.region}</p>
            <p className={`text-sm font-semibold sac-kpi-num ${r.attainment >= 100 ? "text-chart-2" : r.attainment >= 80 ? "text-foreground" : "text-destructive"}`}>{r.attainment}%</p>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}