import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard } from "@/components/SacKpi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { PackageSearch, Loader2, Search, Package, PackageX, Ban } from "lucide-react";

const STATUS_COLORS = {
  active: "hsl(var(--chart-2))",
  discontinued: "hsl(var(--muted-foreground))",
  blocked: "hsl(var(--destructive))",
  new_launch: "hsl(var(--chart-1))",
};
const ECOM_COLORS = {
  available: "hsl(var(--chart-2))",
  blocked: "hsl(var(--destructive))",
  restricted: "hsl(var(--accent))",
  not_listed: "hsl(var(--muted-foreground))",
};
const fmt = (v) => "AED " + (v || 0).toFixed(2);

export default function ArticleMasterView() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    (async () => {
      try {
        const data = await base44.entities.ArticleMaster.list("-updated_date", 300);
        setArticles(data || []);
      } catch { setArticles([]); }
      finally { setLoading(false); }
    })();
  }, []);

  const categories = useMemo(() => ["all", ...Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))], [articles]);

  const filtered = useMemo(() => {
    return articles
      .filter((a) => categoryFilter === "all" || a.category === categoryFilter)
      .filter((a) => statusFilter === "all" || a.article_status === statusFilter)
      .filter((a) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (a.article_code || "").toLowerCase().includes(q) || (a.article_name || "").toLowerCase().includes(q) || (a.brand || "").toLowerCase().includes(q);
      });
  }, [articles, search, categoryFilter, statusFilter]);

  const kpis = useMemo(() => {
    const total = articles.length;
    const active = articles.filter((a) => a.article_status === "active").length;
    const discontinued = articles.filter((a) => a.article_status === "discontinued").length;
    const blocked = articles.filter((a) => a.article_status === "blocked" || a.ecom_status === "blocked").length;
    return { total, active, discontinued, blocked };
  }, [articles]);

  // Category distribution
  const categoryData = useMemo(() => {
    const byCat = {};
    articles.forEach((a) => {
      const c = a.category || "Uncategorized";
      byCat[c] = (byCat[c] || 0) + 1;
    });
    return Object.entries(byCat).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [articles]);

  // Status distribution
  const statusData = useMemo(() => {
    const byStatus = {};
    articles.forEach((a) => {
      const s = a.article_status || "active";
      byStatus[s] = (byStatus[s] || 0) + 1;
    });
    return Object.entries(byStatus).map(([name, value]) => ({ name, value }));
  }, [articles]);

  // Margin by category
  const marginData = useMemo(() => {
    const byCat = {};
    articles.forEach((a) => {
      const c = a.category || "Uncategorized";
      if (!byCat[c]) byCat[c] = { name: c, totalMargin: 0, count: 0 };
      byCat[c].totalMargin += a.margin_pct || 0;
      byCat[c].count++;
    });
    return Object.values(byCat).map((d) => ({ name: d.name, margin: d.count ? Math.round(d.totalMargin / d.count) : 0 })).sort((a, b) => b.margin - a.margin);
  }, [articles]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <PackageSearch className="h-7 w-7 text-chart-1" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Article Master</h1>
          <p className="text-sm text-muted-foreground">Product master data browser with status flags, pricing, and margin by article.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Articles" value={kpis.total} icon={Package} accent="primary" />
        <KpiTile label="Active" value={kpis.active} icon={Package} accent="green" />
        <KpiTile label="Discontinued" value={kpis.discontinued} icon={PackageX} accent="orange" />
        <KpiTile label="Blocked" value={kpis.blocked} icon={Ban} accent="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Articles by Category" subtitle="Top categories by article count">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={50}>
                {categoryData.map((_, i) => <Cell key={i} fill={`hsl(var(--chart-${(i % 6) + 1}))`} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Avg Margin % by Category" subtitle="Gross margin percentage by product category">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={marginData} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" unit="%" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={100} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [`${v}%`, "Avg Margin"]} />
              <Bar dataKey="margin" name="Margin %" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard
        title="Article Browser"
        subtitle={`${filtered.length} articles`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search code, name, brand…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-md border border-input bg-transparent pl-8 pr-3 py-1.5 text-sm w-56"
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-md border border-input bg-transparent px-2 py-1.5 text-sm">
              {categories.map((c) => <option key={c} value={c}>{c === "all" ? "All Categories" : c}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-input bg-transparent px-2 py-1.5 text-sm">
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="discontinued">Discontinued</option>
              <option value="blocked">Blocked</option>
              <option value="new_launch">New Launch</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto -mx-5 max-h-[520px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card z-10">
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Article</th>
                <th className="px-5 py-2 font-medium">Category</th>
                <th className="px-5 py-2 font-medium">Brand</th>
                <th className="px-5 py-2 font-medium text-right">RSP</th>
                <th className="px-5 py-2 font-medium text-right">Cost</th>
                <th className="px-5 py-2 font-medium text-right">Margin %</th>
                <th className="px-5 py-2 font-medium text-right">Stores</th>
                <th className="px-5 py-2 font-medium">Status</th>
                <th className="px-5 py-2 font-medium">E-com</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-foreground">{a.article_name}</p>
                    <p className="text-xs text-muted-foreground">{a.article_code}</p>
                  </td>
                  <td className="px-5 py-2.5 text-xs">{a.category}</td>
                  <td className="px-5 py-2.5 text-xs">{a.brand || "—"}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{fmt(a.rsp)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{fmt(a.cost_price)}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num font-medium">
                    <span className={(a.margin_pct || 0) >= 30 ? "text-chart-2" : (a.margin_pct || 0) >= 15 ? "text-accent" : "text-destructive"}>
                      {a.margin_pct || 0}%
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{a.assigned_stores || 0}</td>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: `${STATUS_COLORS[a.article_status] || "hsl(var(--muted))"}15`, color: STATUS_COLORS[a.article_status] || "hsl(var(--muted-foreground))" }}>
                      {(a.article_status || "active").replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: `${ECOM_COLORS[a.ecom_status] || "hsl(var(--muted))"}15`, color: ECOM_COLORS[a.ecom_status] || "hsl(var(--muted-foreground))" }}>
                      {(a.ecom_status || "available").replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={9} className="px-5 py-8 text-center text-muted-foreground">No articles match the current filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}