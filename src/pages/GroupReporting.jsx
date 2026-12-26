import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { canManagePlatform } from "@/lib/auth";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell
} from "recharts";
import { Layers, Plus, FileCheck, RefreshCw, GitCompareArrows, Coins, Building2 } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["data_collection", "validation", "elimination", "currency_translation", "consolidation_of_investments", "intercompany_matching", "matrix_consolidation"];

export default function GroupReporting() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    entry_number: "", consolidation_unit: "", consolidation_group: "G100",
    period: "2026-07", version: "actual", category: "data_collection",
    fs_item: "", amount_lc: "", currency: "AED", due_date: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.ConsolidationEntry.list("-updated_date", 100);
      setEntries(data);
    } catch (e) {
      toast.error("Could not load consolidation entries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => entries.filter((e) => filter === "all" || e.status === filter), [entries, filter]);

  const stats = useMemo(() => ({
    open: entries.filter((e) => e.status === "open" || e.status === "in_review").length,
    posted: entries.filter((e) => e.status === "posted" || e.status === "eliminated").length,
    eliminations: entries.filter((e) => e.category === "elimination" || e.category === "intercompany_matching").length,
    groupTotal: entries.reduce((s, e) => s + (e.amount_gc || 0), 0),
  }), [entries]);

  const categoryData = CATEGORIES.map((c) => ({
    name: c.replace(/_/g, " "),
    count: entries.filter((e) => e.category === c).length,
  })).filter((d) => d.count > 0);

  const statusPie = ["open", "in_review", "posted", "eliminated", "rejected"].map((s) => ({
    name: s.replace(/_/g, " "),
    value: entries.filter((e) => e.status === s).length,
  })).filter((d) => d.value > 0);
  const PIE_COLORS = ["hsl(var(--chart-3))", "hsl(var(--chart-5))", "hsl(var(--chart-2))", "hsl(var(--chart-1))", "hsl(var(--chart-6))"];

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        entry_number: form.entry_number || `CON-${Date.now().toString().slice(-6)}`,
        amount_lc: Number(form.amount_lc) || 0,
        amount_gc: Number(form.amount_lc) || 0,
        status: "open",
        subtask_owner: user?.full_name || user?.email,
      };
      await base44.entities.ConsolidationEntry.create(payload);
      toast.success("Consolidation entry created");
      setShowForm(false);
      setForm({ ...form, entry_number: "", fs_item: "", amount_lc: "" });
      load();
    } catch {
      toast.error("Failed to create entry");
    }
  };

  const advance = async (entry, status) => {
    try {
      await base44.entities.ConsolidationEntry.update(entry.id, { status });
      toast.success(`Entry ${status}`);
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <Layers className="h-6 w-6 text-chart-4" /> SAP Group Reporting
          </h1>
          <p className="text-sm text-muted-foreground">Consolidation close, eliminations, currency translation & intercompany matching.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
          {canManagePlatform(user) && (
            <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Entry</Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Open Tasks" value={stats.open} icon={RefreshCw} accent="accent" />
        <KpiTile label="Posted / Eliminated" value={stats.posted} icon={FileCheck} accent="green" />
        <KpiTile label="Elimination Entries" value={stats.eliminations} icon={GitCompareArrows} accent="purple" />
        <KpiTile label="Group Currency Total" value={`AED ${(stats.groupTotal / 1e6).toFixed(2)}M`} icon={Coins} accent="primary" />
      </div>

      {showForm && canManagePlatform(user) && (
        <SectionCard title="New Consolidation Entry" subtitle="Data collection task for the current period">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Input placeholder="Entry no. (auto)" value={form.entry_number} onChange={(e) => setForm({ ...form, entry_number: e.target.value })} />
            <Input placeholder="Consolidation unit" required value={form.consolidation_unit} onChange={(e) => setForm({ ...form, consolidation_unit: e.target.value })} />
            <Input placeholder="FS item" value={form.fs_item} onChange={(e) => setForm({ ...form, fs_item: e.target.value })} />
            <Input placeholder="Amount (LC)" type="number" value={form.amount_lc} onChange={(e) => setForm({ ...form, amount_lc: e.target.value })} />
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.version} onValueChange={(v) => setForm({ ...form, version: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["actual", "plan", "budget", "simulation"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create Entry</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Consolidation Tasks by Category" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" angle={-20} textAnchor="end" height={70} />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
        <SectionCard title="Close Status" subtitle="Current period">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={statusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2}>
                {statusPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard
        title="Consolidation Entries"
        subtitle={`${filtered.length} entries`}
        action={
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {["open", "in_review", "posted", "eliminated", "rejected"].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      >
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">Entry</th>
                <th className="px-5 py-2 font-medium">Cons. Unit</th>
                <th className="px-5 py-2 font-medium">Category</th>
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium text-right">Amount (GC)</th>
                <th className="px-5 py-2 font-medium">Status</th>
                {canManagePlatform(user) && <th className="px-5 py-2 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5 font-medium">{e.entry_number}</td>
                  <td className="px-5 py-2.5"><span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-muted-foreground" />{e.consolidation_unit}</span></td>
                  <td className="px-5 py-2.5 capitalize">{e.category?.replace(/_/g, " ")}</td>
                  <td className="px-5 py-2.5">{e.period}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(e.amount_gc || 0).toLocaleString()} {e.currency}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={e.status} /></td>
                  {canManagePlatform(user) && (
                    <td className="px-5 py-2.5 text-right">
                      {e.status === "open" && <Button size="sm" variant="outline" onClick={() => advance(e, "in_review")}>Review</Button>}
                      {e.status === "in_review" && (
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" onClick={() => advance(e, "posted")}>Post</Button>
                          <Button size="sm" variant="destructive" onClick={() => advance(e, "rejected")}>Reject</Button>
                        </div>
                      )}
                      {(e.status === "posted" || e.status === "eliminated" || e.status === "rejected") && <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  )}
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={canManagePlatform(user) ? 7 : 6} className="px-5 py-8 text-center text-muted-foreground">No consolidation entries found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}