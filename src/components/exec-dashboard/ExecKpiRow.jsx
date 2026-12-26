import React from "react";
import KpiTile from "@/components/SacKpi";
import { TrendingUp, Package, Wallet, Target, FileBarChart2, Layers } from "lucide-react";

export default function ExecKpiRow({ metrics }) {
  const fmt = (n) =>
    n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(0) + "K" : String(Math.round(n));

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <KpiTile label="Total Revenue" value={`AED ${fmt(metrics.totalSales)}`} trend={`${metrics.salesAttainment}% target`} trendDir={metrics.salesAttainment >= 100 ? "up" : "down"} icon={TrendingUp} accent="green" />
      <KpiTile label="Inventory Value" value={`AED ${fmt(metrics.stockValue)}`} trend={`${metrics.lowStockCount} low / ${metrics.outOfStockCount} out`} trendDir={metrics.outOfStockCount > 0 ? "down" : "up"} icon={Package} accent="accent" />
      <KpiTile label="Budget Utilization" value={`${metrics.budgetUtilization}%`} trend={`AED ${fmt(metrics.consumed)} used`} trendDir={metrics.budgetUtilization > 90 ? "down" : "up"} icon={Wallet} accent="purple" />
      <KpiTile label="Forecast Accuracy" value={`${metrics.forecastAccuracy}%`} trend={`${metrics.variancePct}% variance`} trendDir={metrics.forecastAccuracy >= 85 ? "up" : "down"} icon={Target} accent="primary" />
      <KpiTile label="Pending Decisions" value={metrics.pendingDecisions} trend={`AED ${fmt(metrics.decisionImpact)} impact`} icon={FileBarChart2} accent="red" />
      <KpiTile label="Open Consolidations" value={metrics.openConsolidations} trend={`${metrics.postedConsolidations} posted`} icon={Layers} accent="primary" />
    </div>
  );
}