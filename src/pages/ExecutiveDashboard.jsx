import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import ExecKpiRow from "@/components/exec-dashboard/ExecKpiRow";
import CombinedTrendChart from "@/components/exec-dashboard/CombinedTrendChart";
import ModuleHealthCards from "@/components/exec-dashboard/ModuleHealthCards";
import ExecAlerts from "@/components/exec-dashboard/ExecAlerts";
import RegionalPerformance from "@/components/exec-dashboard/RegionalPerformance";
import CrossModuleTrendChart from "@/components/exec-dashboard/CrossModuleTrendChart";
import { SectionCard, StatusBadge } from "@/components/SacKpi";
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { Activity, Loader2 } from "lucide-react";
import { useDataScope } from "@/hooks/useDataScope";

export default function ExecutiveDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { scope } = useDataScope();

  useEffect(() => {
    (async () => {
      try {
        const [inventory, salesPlans, budgets, consolidations, workflows, scorecards, decisions] = await Promise.all([
          scope ? base44.entities.StoreInventory.filter(scope, "-updated_date", 200) : base44.entities.StoreInventory.list("-updated_date", 200),
          scope ? base44.entities.SalesOpPlan.filter(scope, "-updated_date", 200) : base44.entities.SalesOpPlan.list("-updated_date", 200),
          base44.entities.Budget.list("-updated_date", 200),
          base44.entities.ConsolidationEntry.list("-updated_date", 200),
          base44.entities.WorkflowApproval.list("-updated_date", 100),
          scope ? base44.entities.StoreScorecard.filter(scope, "-updated_date", 200) : base44.entities.StoreScorecard.list("-updated_date", 200),
          base44.entities.DecisionReport.list("-updated_date", 100),
        ]);
        setData({ inventory, salesPlans, budgets, consolidations, workflows, scorecards, decisions });
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [JSON.stringify(scope)]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-20 text-muted-foreground">Unable to load dashboard data.</div>;
  }

  const { inventory, salesPlans, budgets, consolidations, workflows, scorecards, decisions } = data;

  /* ---- compute metrics ---- */
  const stockValue = inventory.reduce((s, i) => s + (i.stock_value || 0), 0);
  const lowStockCount = inventory.filter((i) => i.stock_status === "low_stock").length;
  const outOfStockCount = inventory.filter((i) => i.stock_status === "out_of_stock").length;
  const statusBreakdown = ["in_stock", "low_stock", "out_of_stock", "overstock"].map((status) => ({
    status,
    count: inventory.filter((i) => i.stock_status === status).length,
  })).filter((s) => s.count > 0);

  const totalSales = scorecards.reduce((s, r) => s + (r.sales_amount || 0), 0);
  const totalTarget = scorecards.reduce((s, r) => s + (r.sales_target || 0), 0);
  const salesAttainment = totalTarget > 0 ? Math.round((totalSales / totalTarget) * 100) : 0;

  const totalBudget = budgets.reduce((s, b) => s + (b.budget_amount || 0), 0);
  const consumed = budgets.reduce((s, b) => s + (b.consumed_amount || 0), 0);
  const budgetUtilization = totalBudget > 0 ? Math.round((consumed / totalBudget) * 100) : 0;

  const forecastValue = salesPlans.reduce((s, p) => s + (p.forecast_value || 0), 0);
  const actualSales = salesPlans.reduce((s, p) => s + (p.actual_sales || 0), 0);
  const variance = actualSales - forecastValue;
  const variancePct = forecastValue > 0 ? Math.round((variance / forecastValue) * 100) : 0;
  const forecastAccuracy = forecastValue > 0 ? Math.round(100 - Math.abs(variancePct)) : 0;
  const pendingPlans = salesPlans.filter((p) => p.status === "draft" || p.status === "submitted").length;

  const openConsolidations = consolidations.filter((c) => c.status === "open" || c.status === "in_review").length;
  const postedConsolidations = consolidations.filter((c) => c.status === "posted").length;
  const pendingApprovals = workflows.filter((w) => w.status === "pending").length;

  const pendingDecisions = decisions.filter((d) => d.decision_outcome === "pending").length;
  const decisionImpact = decisions.filter((d) => d.decision_outcome === "pending").reduce((s, d) => s + (d.financial_impact || 0), 0);

  const metrics = {
    totalSales, salesAttainment, stockValue, lowStockCount, outOfStockCount,
    budgetUtilization, consumed, forecastAccuracy, variancePct,
    pendingDecisions, decisionImpact, openConsolidations, postedConsolidations,
  };

  const invHealth = { stockValue, skuCount: inventory.length, lowCount: lowStockCount, outCount: outOfStockCount, statusBreakdown };
  const sopHealth = { forecastValue, actualSales, variance, variancePct, pendingCount: pendingPlans };
  const finHealth = { totalBudget, consumed, utilization: budgetUtilization, pendingApprovals };

  const budgetGauge = [{ name: "utilization", value: budgetUtilization, fill: budgetUtilization > 90 ? "hsl(var(--destructive))" : budgetUtilization > 75 ? "hsl(var(--accent))" : "hsl(var(--chart-2))" }];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Activity className="h-7 w-7 text-chart-1" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Executive Dashboard</h1>
          <p className="text-sm text-muted-foreground">Combined metrics across inventory, S&OP, and financial modules — live from all entities.</p>
        </div>
      </div>

      <ExecKpiRow metrics={metrics} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <CombinedTrendChart scorecards={scorecards} salesPlans={salesPlans} />
        <SectionCard title="Budget Utilization" subtitle="Consumed vs total budget">
          <ResponsiveContainer width="100%" height={300}>
            <RadialBarChart innerRadius="65%" outerRadius="100%" data={budgetGauge} startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar background dataKey="value" cornerRadius={8} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="-mt-44 text-center pointer-events-none">
            <p className="text-3xl font-bold sac-kpi-num text-foreground">{budgetUtilization}%</p>
            <p className="text-xs text-muted-foreground">of AED {totalBudget >= 1e6 ? (totalBudget / 1e6).toFixed(1) + "M" : totalBudget.toLocaleString()}</p>
          </div>
          <div className="mt-20 flex justify-center gap-6 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Consumed</p>
              <p className="font-semibold sac-kpi-num text-foreground">AED {consumed >= 1e6 ? (consumed / 1e6).toFixed(1) + "M" : consumed.toLocaleString()}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Available</p>
              <p className="font-semibold sac-kpi-num text-chart-2">AED {(totalBudget - consumed) >= 1e6 ? ((totalBudget - consumed) / 1e6).toFixed(1) + "M" : (totalBudget - consumed).toLocaleString()}</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <CrossModuleTrendChart budgets={budgets} scorecards={scorecards} salesPlans={salesPlans} />

      <ModuleHealthCards inv={invHealth} sop={sopHealth} fin={finHealth} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RegionalPerformance scorecards={scorecards} />
        <ExecAlerts inventory={inventory} budgets={budgets} consolidations={consolidations} decisions={decisions} />
      </div>

      <SectionCard title="Decision Pipeline" subtitle="Pending executive decisions ranked by financial impact">
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Report</th>
                <th className="px-5 py-2 font-medium">Type</th>
                <th className="px-5 py-2 font-medium">Priority</th>
                <th className="px-5 py-2 font-medium text-right">Financial Impact</th>
                <th className="px-5 py-2 font-medium">Due By</th>
                <th className="px-5 py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {decisions.filter((d) => d.decision_outcome === "pending").sort((a, b) => (b.financial_impact || 0) - (a.financial_impact || 0)).slice(0, 6).map((d) => (
                <tr key={d.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-foreground">{d.report_number}</p>
                    <p className="text-xs text-muted-foreground">{d.title}</p>
                  </td>
                  <td className="px-5 py-2.5 capitalize text-xs">{(d.report_type || "").replace(/_/g, " ")}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={d.priority} /></td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num font-medium">AED {(d.financial_impact || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-xs">{d.decision_required_by || "—"}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={d.decision_outcome} /></td>
                </tr>
              ))}
              {decisions.filter((d) => d.decision_outcome === "pending").length === 0 && (
                <tr><td colSpan={6} className="px-5 py-6 text-center text-muted-foreground">No pending decisions.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}