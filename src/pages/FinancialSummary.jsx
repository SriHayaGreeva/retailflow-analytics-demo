import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell } from "recharts";
import { Calculator, Loader2, TrendingUp, TrendingDown, DollarSign, Percent } from "lucide-react";
import { useDataScope } from "@/hooks/useDataScope";

const REGIONS = ["all", "North", "South", "East", "West", "Central"];
const fmt = (v) => "AED " + (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : Math.round(v || 0).toLocaleString());

export default function FinancialSummary() {
  const [pnl, setPnl] = useState([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState("all");
  const { scope, isScoped, label } = useDataScope();

  useEffect(() => {
    (async () => {
      try {
        const data = scope
          ? await base44.entities.StorePnL.filter(scope, "-updated_date", 300)
          : await base44.entities.StorePnL.list("-updated_date", 300);
        setPnl(data || []);
      } catch { setPnl([]); }
      finally { setLoading(false); }
    })();
  }, [JSON.stringify(scope)]);

  const filtered = useMemo(() => pnl.filter((p) => region === "all" || p.region === region), [pnl, region]);

  const totals = useMemo(() => {
    const revenue = filtered.reduce((s, p) => s + (p.revenue || 0), 0);
    const cogs = filtered.reduce((s, p) => s + (p.cogs || 0), 0);
    const grossMargin = filtered.reduce((s, p) => s + (p.gross_margin || 0), 0);
    const totalOpex = filtered.reduce((s, p) => s + (p.total_opex || 0), 0);
    const netMargin = filtered.reduce((s, p) => s + (p.net_margin || 0), 0);
    const grossPct = revenue > 0 ? Math.round((grossMargin / revenue) * 100) : 0;
    const netPct = revenue > 0 ? Math.round((netMargin / revenue) * 100) : 0;
    return { revenue, cogs, grossMargin, totalOpex, netMargin, grossPct, netPct };
  }, [filtered]);

  // Revenue & margin by region
  const regionData = useMemo(() => {
    const byRegion = {};
    filtered.forEach((p) => {
      const r = p.region || "Unknown";
      if (!byRegion[r]) byRegion[r] = { name: r, revenue: 0, netMargin: 0, count: 0 };
      byRegion[r].revenue += p.revenue || 0;
      byRegion[r].netMargin += p.net_margin || 0;
      byRegion[r].count++;
    });
    return Object.values(byRegion);
  }, [filtered]);

  // Cost breakdown
  const costData = useMemo(() => {
    const labor = filtered.reduce((s, p) => s + (p.labor_cost || 0), 0);
    const warehouse = filtered.reduce((s, p) => s + (p.warehouse_cost || 0), 0);
    const operating = filtered.reduce((s, p) => s + (p.operating_cost || 0), 0);
    const cogs = filtered.reduce((s, p) => s + (p.cogs || 0), 0);
    return [
      { name: "COGS", value: cogs, fill: "hsl(var(--chart-1))" },
      { name: "Labor", value: labor, fill: "hsl(var(--chart-3))" },
      { name: "Warehouse", value: warehouse, fill: "hsl(var(--chart-4))" },
      { name: "Operating", value: operating, fill: "hsl(var(--chart-5))" },
    ].filter((d) => d.value > 0);
  }, [filtered]);

  // Top/bottom stores by net margin
  const storeData = useMemo(() => {
    return [...filtered].sort((a, b) => (b.net_margin || 0) - (a.net_margin || 0)).slice(0, 15);
  }, [filtered]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Calculator className="h-7 w-7 text-chart-1" />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Financial Summary</h1>
            <p className="text-sm text-muted-foreground">Store-wise revenue, cost, and margin — regional P&L across the retail network.</p>
          </div>
        </div>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="rounded-md border border-input bg-transparent px-3 py-1.5 text-sm">
          {REGIONS.map((r) => <option key={r} value={r}>{r === "all" ? "All Regions" : r}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Revenue" value={fmt(totals.revenue)} icon={DollarSign} accent="primary" />
        <KpiTile label="Gross Margin" value={fmt(totals.grossMargin)} icon={TrendingUp} accent="green" />
        <KpiTile label="Net Margin" value={fmt(totals.netMargin)} icon={totals.netMargin >= 0 ? TrendingUp : TrendingDown} accent={totals.netMargin >= 0 ? "green" : "red"} />
        <KpiTile label="Net Margin %" value={`${totals.netPct}%`} icon={Percent} accent="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Revenue & Net Margin by Region" subtitle="AED by region">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={regionData} margin={{ left: 0, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => v >= 1e6 ? (v / 1e6).toFixed(0) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : v} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="netMargin" name="Net Margin" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Cost Breakdown" subtitle="Total cost composition (AED)">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={costData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={50}>
                {costData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard title="Store P&L Summary" subtitle={`${storeData.length} stores — sorted by net margin`}>
        <div className="overflow-x-auto -mx-5 max-h-[520px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card z-10">
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Store</th>
                <th className="px-5 py-2 font-medium">Region</th>
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium text-right">Revenue</th>
                <th className="px-5 py-2 font-medium text-right">COGS</th>
                <th className="px-5 py-2 font-medium text-right">Gross Margin</th>
                <th className="px-5 py-2 font-medium text-right">Total Opex</th>
                <th className="px-5 py-2 font-medium text-right">Net Margin</th>
                <th className="px-5 py-2 font-medium text-right">Net %</th>
                <th className="px-5 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {storeData.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-foreground">{p.store_name || p.store_code}</p>
                  </td>
                  <td className="px-5 py-2.5 text-xs">{p.region}</td>
                  <td className="px-5 py-2.5 text-xs">{p.period}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{fmt(p.revenue)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num text-muted-foreground">{fmt(p.cogs)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num font-medium text-chart-2">{fmt(p.gross_margin)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num text-muted-foreground">{fmt(p.total_opex)}</td>
                  <td className={`px-5 py-2.5 text-right sac-kpi-num font-medium ${(p.net_margin || 0) >= 0 ? "text-chart-2" : "text-destructive"}`}>
                    {fmt(p.net_margin)}
                  </td>
                  <td className={`px-5 py-2.5 text-right sac-kpi-num font-medium ${(p.net_margin_pct || 0) >= 0 ? "text-chart-2" : "text-destructive"}`}>
                    {p.net_margin_pct || 0}%
                  </td>
                  <td className="px-5 py-2.5"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
              {storeData.length === 0 && <tr><td colSpan={10} className="px-5 py-8 text-center text-muted-foreground">No P&L data.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}