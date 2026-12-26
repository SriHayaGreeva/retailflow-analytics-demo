import React, { useMemo, useState } from "react";
import { SectionCard } from "@/components/SacKpi";
import { ResponsiveContainer, ComposedChart, Area, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";

/* Normalize budget fiscal_period (P01..P12) + fiscal_year to YYYY-MM */
function normBudgetPeriod(b) {
  const yr = b.fiscal_year || "";
  const p = (b.fiscal_period || "").replace(/^P/i, "").padStart(2, "0");
  return p ? `${yr}-${p}` : yr;
}

const fmtAED = (v) => "AED " + (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : Math.round(v).toLocaleString());

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-md text-xs">
      <p className="font-semibold text-foreground mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-muted-foreground">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-medium text-foreground">{fmtAED(p.value || 0)}</span>
        </p>
      ))}
    </div>
  );
}

export default function CrossModuleTrendChart({ budgets, scorecards, salesPlans }) {
  const [view, setView] = useState("all"); // all | spend | sales

  const data = useMemo(() => {
    const byPeriod = {};
    // Budget consumed by period
    (budgets || []).forEach((b) => {
      const p = normBudgetPeriod(b);
      if (!p) return;
      if (!byPeriod[p]) byPeriod[p] = { period: p, budgetConsumed: 0, sales: 0, forecast: 0 };
      byPeriod[p].budgetConsumed += b.consumed_amount || 0;
    });
    // Sales from scorecards
    (scorecards || []).forEach((s) => {
      const p = s.period || "";
      if (!p) return;
      if (!byPeriod[p]) byPeriod[p] = { period: p, budgetConsumed: 0, sales: 0, forecast: 0 };
      byPeriod[p].sales += s.sales_amount || 0;
    });
    // Forecast from S&OP
    (salesPlans || []).forEach((sp) => {
      const p = sp.plan_period || "";
      if (!p) return;
      if (!byPeriod[p]) byPeriod[p] = { period: p, budgetConsumed: 0, sales: 0, forecast: 0 };
      byPeriod[p].forecast += sp.forecast_value || 0;
    });
    return Object.values(byPeriod).sort((a, b) => a.period.localeCompare(b.period));
  }, [budgets, scorecards, salesPlans]);

  // Compute spend-to-sales efficiency ratio
  const totals = data.reduce(
    (acc, d) => ({
      spend: acc.spend + d.budgetConsumed,
      sales: acc.sales + d.sales,
    }),
    { spend: 0, sales: 0 }
  );
  const efficiency = totals.spend > 0 ? Math.round((totals.sales / totals.spend) * 100) : 0;

  const showSpend = view === "all" || view === "spend";
  const showSales = view === "all" || view === "sales";

  return (
    <SectionCard
      title="Cross-Module Trend Analysis"
      subtitle="Budget spend vs store sales vs forecast — by period (AED)"
      action={
        <div className="flex items-center gap-1.5">
          {[
            { key: "all", label: "All" },
            { key: "spend", label: "Spend" },
            { key: "sales", label: "Sales" },
          ].map((opt) => (
            <button
              key={opt.key}
              onClick={() => setView(opt.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                view === opt.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          Spend-to-Sales Efficiency:
          <span className={`flex items-center gap-1 font-semibold ${efficiency >= 100 ? "text-chart-2" : "text-accent"}`}>
            {efficiency >= 100 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {efficiency}%
          </span>
        </span>
        <span className="text-muted-foreground">
          Total Spend: <span className="font-medium text-foreground">{fmtAED(totals.spend)}</span>
        </span>
        <span className="text-muted-foreground">
          Total Sales: <span className="font-medium text-foreground">{fmtAED(totals.sales)}</span>
        </span>
      </div>

      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="grad-spend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-3))" stopOpacity={0.3} />
              <stop offset="100%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="grad-sales" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="period" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => (v >= 1e6 ? (v / 1e6).toFixed(0) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : v)} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          {showSpend && (
            <Area type="monotone" dataKey="budgetConsumed" name="Budget Spend" stroke="hsl(var(--chart-3))" strokeWidth={2} fill="url(#grad-spend)" />
          )}
          {showSales && (
            <>
              <Bar dataKey="sales" name="Store Sales" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} barSize={24} />
              <Line type="monotone" dataKey="forecast" name="S&OP Forecast" stroke="hsl(var(--chart-4))" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 3 }} />
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}