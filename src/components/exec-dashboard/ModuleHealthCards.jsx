import React from "react";
import { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Link } from "react-router-dom";
import { Boxes, CalendarClock, Wallet, ArrowRight } from "lucide-react";

function MiniStat({ label, value, sub }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold sac-kpi-num text-foreground">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}

export default function ModuleHealthCards({ inv, sop, fin }) {
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(0) + "K" : String(Math.round(n)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Link to="/store-inventory" className="group">
        <SectionCard title="Inventory Health" subtitle="Stock & replenishment" className="h-full hover:border-primary/40 transition-colors">
          <div className="flex items-start justify-between mb-4">
            <Boxes className="h-8 w-8 text-chart-3" />
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MiniStat label="Total Stock Value" value={`AED ${fmt(inv.stockValue)}`} />
            <MiniStat label="SKUs Tracked" value={inv.skuCount} />
            <MiniStat label="Low Stock" value={inv.lowCount} sub="needs reorder" />
            <MiniStat label="Out of Stock" value={inv.outCount} sub="critical" />
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {inv.statusBreakdown.map((s) => (
              <StatusBadge key={s.status} status={s.status} />
            ))}
          </div>
        </SectionCard>
      </Link>

      <Link to="/sales-op-planning" className="group">
        <SectionCard title="S&OP Performance" subtitle="Forecast vs actual" className="h-full hover:border-primary/40 transition-colors">
          <div className="flex items-start justify-between mb-4">
            <CalendarClock className="h-8 w-8 text-chart-5" />
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MiniStat label="Forecast Value" value={`AED ${fmt(sop.forecastValue)}`} />
            <MiniStat label="Actual Sales" value={`AED ${fmt(sop.actualSales)}`} />
            <MiniStat label="Variance" value={`${sop.variancePct}%`} sub={sop.variance >= 0 ? "over forecast" : "under forecast"} />
            <MiniStat label="Pending Plans" value={sop.pendingCount} sub="awaiting approval" />
          </div>
        </SectionCard>
      </Link>

      <Link to="/fund-management" className="group">
        <SectionCard title="Financial Health" subtitle="Budget & consolidation" className="h-full hover:border-primary/40 transition-colors">
          <div className="flex items-start justify-between mb-4">
            <Wallet className="h-8 w-8 text-chart-1" />
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MiniStat label="Total Budget" value={`AED ${fmt(fin.totalBudget)}`} />
            <MiniStat label="Consumed" value={`AED ${fmt(fin.consumed)}`} />
            <MiniStat label="Utilization" value={`${fin.utilization}%`} sub={fin.utilization > 90 ? "exceeded" : "on track"} />
            <MiniStat label="Pending Approvals" value={fin.pendingApprovals} sub="workflows" />
          </div>
        </SectionCard>
      </Link>
    </div>
  );
}