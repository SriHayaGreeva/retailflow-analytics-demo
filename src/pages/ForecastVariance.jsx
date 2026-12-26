import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard } from "@/components/SacKpi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Cell } from "recharts";
import { TrendingDown, AlertTriangle, CheckCircle2, Loader2, Gauge } from "lucide-react";
import { useDataScope } from "@/hooks/useDataScope";

/* Variance classification thresholds (by absolute variance %) */
const TOLERANCE = 5;   // within ±5% = on track
const WARNING = 15;    // ±5–15% = watch; beyond = significant gap

function classify(variancePct) {
  const abs = Math.abs(variancePct);
  if (abs <= TOLERANCE) return { level: "on_track", label: "On Track", color: "hsl(var(--chart-2))", bg: "bg-chart-2/10", text: "text-chart-2", icon: CheckCircle2 };
  if (abs <= WARNING) return { level: "watch", label: "Watch", color: "hsl(var(--accent))", bg: "bg-accent/10", text: "text-accent", icon: AlertTriangle };
  return { level: "significant", label: "Significant Gap", color: "hsl(var(--destructive))", bg: "bg-destructive/10", text: "text-destructive", icon: TrendingDown };
}

const fmtAED = (v) => "AED " + (Math.round(v) || 0).toLocaleString();
const fmtPct = (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;

export default function ForecastVariance() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all | on_track | watch | significant
  const [regionFilter, setRegionFilter] = useState("all");
  const { scope, isScoped, label } = useDataScope();

  useEffect(() => {
    (async () => {
      try {
        const data = scope
          ? await base44.entities.SalesOpPlan.filter(scope, "-updated_date", 300)
          : await base44.entities.SalesOpPlan.list("-updated_date", 300);
        setPlans(data || []);
      } catch {
        setPlans([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [JSON.stringify(scope)]);

  const rows = useMemo(() => {
    return plans.map((p) => {
      const forecast = p.sales_forecast || 0;
      const actual = p.actual_sales || 0;
      const variance = actual - forecast;
      const variancePct = forecast > 0 ? (variance / forecast) * 100 : 0;
      const cls = classify(variancePct);
      return { ...p, forecast, actual, variance, variancePct, cls };
    });
  }, [plans]);

  const regions = useMemo(() => ["all", ...Array.from(new Set(rows.map((r) => r.region).filter(Boolean)))], [rows]);

  const filtered = useMemo(() => {
    return rows
      .filter((r) => regionFilter === "all" || r.region === regionFilter)
      .filter((r) => filter === "all" || r.cls.level === filter)
      .sort((a, b) => Math.abs(b.variancePct) - Math.abs(a.variancePct));
  }, [rows, filter, regionFilter]);

  const summary = useMemo(() => {
    const totalForecast = rows.reduce((s, r) => s + r.forecast, 0);
    const totalActual = rows.reduce((s, r) => s + r.actual, 0);
    const totalVariance = totalActual - totalForecast;
    const totalVariancePct = totalForecast > 0 ? (totalVariance / totalForecast) * 100 : 0;
    const onTrack = rows.filter((r) => r.cls.level === "on_track").length;
    const watch = rows.filter((r) => r.cls.level === "watch").length;
    const significant = rows.filter((r) => r.cls.level === "significant").length;
    const avgAccuracy = rows.length > 0
      ? Math.round(rows.reduce((s, r) => s + (100 - Math.abs(r.variancePct)), 0) / rows.length)
      : 0;
    return { totalForecast, totalActual, totalVariance, totalVariancePct, onTrack, watch, significant, avgAccuracy };
  }, [rows]);

  // Top variances for chart (by absolute variance %)
  const chartData = useMemo(() => {
    return [...filtered].sort((a, b) => b.variance - a.variance).slice(0, 12).map((r) => ({
      name: `${r.store_name || r.store_code} · ${(r.product_category || "").slice(0, 12)}`,
      variance: r.variance,
      variancePct: r.variancePct,
      level: r.cls.level,
    }));
  }, [filtered]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Gauge className="h-7 w-7 text-chart-1" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Forecast Variance Analysis</h1>
          <p className="text-sm text-muted-foreground">Automatically calculated gaps between sales forecasts and actuals, with color-coded flags for significant deviations.</p>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Forecast Accuracy" value={`${summary.avgAccuracy}%`} icon={Gauge} accent="primary" />
        <KpiTile label="On Track" value={summary.onTrack} icon={CheckCircle2} accent="green" />
        <KpiTile label="Watch" value={summary.watch} icon={AlertTriangle} accent="orange" />
        <KpiTile label="Significant Gaps" value={summary.significant} icon={TrendingDown} accent="red" />
      </div>

      {/* Summary band */}
      <SectionCard title="Overall Variance" subtitle="Aggregate forecast vs actual across all plans">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-muted-foreground">Total Forecast</p>
            <p className="text-xl font-bold sac-kpi-num text-foreground">{fmtAED(summary.totalForecast)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Actual</p>
            <p className="text-xl font-bold sac-kpi-num text-foreground">{fmtAED(summary.totalActual)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Variance</p>
            <p className={`text-xl font-bold sac-kpi-num ${summary.totalVariance >= 0 ? "text-chart-2" : "text-destructive"}`}>
              {summary.totalVariance >= 0 ? "+" : ""}{fmtAED(summary.totalVariance)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Variance %</p>
            <p className={`text-xl font-bold sac-kpi-num ${summary.totalVariancePct >= 0 ? "text-chart-2" : "text-destructive"}`}>
              {fmtPct(summary.totalVariancePct)}
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Chart */}
      <SectionCard title="Top Variances by Impact" subtitle="Largest absolute gaps (AED) — red = under-forecast, green = over-forecast">
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : v} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={140} />
            <Tooltip
              formatter={(v) => [fmtAED(v), "Variance"]}
              contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }}
            />
            <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" />
            <Bar dataKey="variance" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.variance >= 0 ? "hsl(var(--chart-2))" : "hsl(var(--destructive))"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </SectionCard>

      {/* Detailed table */}
      <SectionCard
        title="Variance Detail"
        subtitle={`${filtered.length} plans — sorted by largest gap`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="rounded-md border border-input bg-transparent px-2 py-1 text-xs"
            >
              {regions.map((r) => <option key={r} value={r}>{r === "all" ? "All Regions" : r}</option>)}
            </select>
            <div className="flex items-center gap-1">
              {[
                { key: "all", label: "All", color: "bg-muted" },
                { key: "on_track", label: "On Track", color: "bg-chart-2" },
                { key: "watch", label: "Watch", color: "bg-accent" },
                { key: "significant", label: "Gap", color: "bg-destructive" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setFilter(opt.key)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === opt.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${opt.color}`} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto -mx-5 max-h-[520px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card z-10">
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Store / Category</th>
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium text-right">Forecast</th>
                <th className="px-5 py-2 font-medium text-right">Actual</th>
                <th className="px-5 py-2 font-medium text-right">Variance</th>
                <th className="px-5 py-2 font-medium text-right">Var %</th>
                <th className="px-5 py-2 font-medium">Flag</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className={`border-b last:border-0 hover:bg-muted/40 ${r.cls.bg}`}>
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-foreground">{r.store_name || r.store_code}</p>
                    <p className="text-xs text-muted-foreground">{r.product_category} · {r.region}</p>
                  </td>
                  <td className="px-5 py-2.5 text-xs">{r.plan_period}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{fmtAED(r.forecast)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{fmtAED(r.actual)}</td>
                  <td className={`px-5 py-2.5 text-right sac-kpi-num font-medium ${r.variance >= 0 ? "text-chart-2" : "text-destructive"}`}>
                    {r.variance >= 0 ? "+" : ""}{fmtAED(r.variance)}
                  </td>
                  <td className={`px-5 py-2.5 text-right sac-kpi-num font-medium ${r.variancePct >= 0 ? "text-chart-2" : "text-destructive"}`}>
                    {fmtPct(r.variancePct)}
                  </td>
                  <td className="px-5 py-2.5">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${r.cls.bg} ${r.cls.text}`}>
                      <r.cls.icon className="h-3.5 w-3.5" />
                      {r.cls.label}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-8 text-center text-muted-foreground">No plans match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}