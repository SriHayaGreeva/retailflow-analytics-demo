import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard } from "@/components/SacKpi";
import { useAuth } from "@/lib/AuthContext";
import { Layers, Wallet, TrendingUp, Package, AlertTriangle, ArrowRight } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function Home() {
  const { user } = useAuth();
  const [stats, setStats] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const [budgets, consolidations, workflows] = await Promise.all([
          base44.entities.Budget.list("-updated_date", 50),
          base44.entities.ConsolidationEntry.list("-updated_date", 50),
          base44.entities.WorkflowApproval.list("-updated_date", 50),
        ]);
        setStats({
          totalBudget: budgets.reduce((s, b) => s + (b.budget_amount || 0), 0),
          consumed: budgets.reduce((s, b) => s + (b.consumed_amount || 0), 0),
          openConsolidations: consolidations.filter((c) => c.status === "open" || c.status === "in_review").length,
          posted: consolidations.filter((c) => c.status === "posted").length,
          pendingApprovals: workflows.filter((w) => w.status === "pending").length,
        });
      } catch {
        setStats({});
      }
    })();
  }, []);

  const salesTrend = [
    { m: "Jan", sales: 42, target: 40 },
    { m: "Feb", sales: 45, target: 42 },
    { m: "Mar", sales: 51, target: 48 },
    { m: "Apr", sales: 48, target: 50 },
    { m: "May", sales: 57, target: 52 },
    { m: "Jun", sales: 63, target: 58 },
    { m: "Jul", sales: 68, target: 64 },
  ];

  const regionSales = [
    { region: "North", value: 4.2 },
    { region: "South", value: 3.8 },
    { region: "East", value: 5.1 },
    { region: "West", value: 3.4 },
    { region: "Central", value: 6.7 },
  ];

  const utilization = stats?.totalBudget ? Math.round((stats.consumed / stats.totalBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Executive Summary</h1>
        <p className="text-sm text-muted-foreground">Consolidated view across 90 stores, 4 warehouses and group finance — sourced from SAP S/4HANA 2022.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Sales (MTD)" value="AED 68.4M" trend="6.2% YoY" trendDir="up" icon={TrendingUp} accent="green" />
        <KpiTile label="Stock Value" value="AED 24.1M" trend="1.4%" trendDir="down" icon={Package} accent="accent" />
        <KpiTile label="Budget Utilization" value={`${utilization || 47}%`} trend="on track" trendDir="up" icon={Wallet} accent="purple" />
        <KpiTile label="Pending Approvals" value={stats?.pendingApprovals ?? "—"} icon={AlertTriangle} accent="primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Sales Trend" subtitle="Monthly revenue vs target (AED M)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={salesTrend}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="m" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Area type="monotone" dataKey="sales" stroke="hsl(var(--chart-1))" strokeWidth={2} fill="url(#g1)" />
              <Area type="monotone" dataKey="target" stroke="hsl(var(--chart-3))" strokeWidth={1.5} strokeDasharray="5 5" fill="none" />
            </AreaChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Regional Sales" subtitle="Current month (AED M)">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={regionSales} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis dataKey="region" type="category" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" width={60} />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Link to="/group-reporting" className="group">
          <SectionCard title="Group Reporting" subtitle="Consolidation close status" className="h-full hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <Layers className="h-8 w-8 text-chart-4 mb-2" />
                <p className="text-2xl font-semibold sac-kpi-num">{stats?.openConsolidations ?? "—"}</p>
                <p className="text-xs text-muted-foreground">open consolidation tasks</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
            </div>
          </SectionCard>
        </Link>

        <Link to="/fund-management" className="group">
          <SectionCard title="Fund Management" subtitle="Budgets & approvals" className="h-full hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <Wallet className="h-8 w-8 text-chart-1 mb-2" />
                <p className="text-2xl font-semibold sac-kpi-num">{stats?.pendingApprovals ?? "—"}</p>
                <p className="text-xs text-muted-foreground">workflows awaiting decision</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
            </div>
          </SectionCard>
        </Link>

        <SectionCard title="Exceptions" subtitle="Critical alerts (today)">
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-destructive" /> 3 stock-outs flagged (North region)</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-accent" /> 2 budget centers exceeded 90% availability control</li>
            <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-chart-3" /> 1 intercompany mismatch pending elimination</li>
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}