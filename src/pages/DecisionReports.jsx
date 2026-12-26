import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { canManagePlatform } from "@/lib/auth";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from "recharts";
import {
  FileBarChart2, Plus, RefreshCw, Send, CheckCircle2, XCircle, Clock,
  AlertTriangle, Lightbulb, TrendingUp, Gavel
} from "lucide-react";
import { toast } from "sonner";

const REPORT_TYPES = [
  "inventory_reorder", "budget_reallocation", "forecast_adjustment", "consolidation_close",
  "performance_review", "risk_assessment", "store_performance", "supply_chain"
];
const PRIORITIES = ["low", "medium", "high", "critical"];
const CONFIDENCE = ["high", "medium", "low"];
const OUTCOMES = ["pending", "approved", "rejected", "deferred", "actioned"];

const TYPE_LABEL = (t) => t.replace(/_/g, " ");

/* ---------------- Overview tab ---------------- */
function OverviewTab({ items }) {
  const totals = useMemo(() => {
    const pending = items.filter((i) => i.decision_outcome === "pending").length;
    const approved = items.filter((i) => i.decision_outcome === "approved" || i.decision_outcome === "actioned").length;
    const rejected = items.filter((i) => i.decision_outcome === "rejected").length;
    const deferred = items.filter((i) => i.decision_outcome === "deferred").length;
    const critical = items.filter((i) => i.priority === "critical" && i.decision_outcome === "pending").length;
    const impact = items.reduce((s, i) => s + (i.financial_impact || 0), 0);
    return { pending, approved, rejected, deferred, critical, impact, total: items.length };
  }, [items]);

  const byType = useMemo(() => {
    const map = {};
    REPORT_TYPES.forEach((t) => (map[t] = 0));
    items.forEach((i) => { if (map[i.report_type] !== undefined) map[i.report_type]++; });
    return Object.entries(map).filter(([, v]) => v > 0).map(([name, value]) => ({ name: TYPE_LABEL(name), value }));
  }, [items]);

  const byOutcome = useMemo(() => {
    const map = { pending: 0, approved: 0, rejected: 0, deferred: 0, actioned: 0 };
    items.forEach((i) => { if (map[i.decision_outcome] !== undefined) map[i.decision_outcome]++; });
    return Object.entries(map).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  }, [items]);

  const byPriority = useMemo(() => {
    const colors = { low: "hsl(var(--chart-5))", medium: "hsl(var(--chart-1))", high: "hsl(var(--chart-3))", critical: "hsl(var(--chart-6))" };
    const map = { low: 0, medium: 0, high: 0, critical: 0 };
    items.forEach((i) => { if (map[i.priority] !== undefined) map[i.priority]++; });
    return Object.entries(map).map(([name, value]) => ({ name, value, fill: colors[name] }));
  }, [items]);

  const pendingCritical = useMemo(
    () => items.filter((i) => i.priority === "critical" && i.decision_outcome === "pending")
      .sort((a, b) => (a.decision_required_by || "").localeCompare(b.decision_required_by || "")),
    [items]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Pending Decisions" value={totals.pending} icon={Clock} accent="accent" />
        <KpiTile label="Approved / Actioned" value={totals.approved} icon={CheckCircle2} accent="green" />
        <KpiTile label="Critical Pending" value={totals.critical} icon={AlertTriangle} accent="red" />
        <KpiTile label="Est. Financial Impact" value={`AED ${(totals.impact / 1e6).toFixed(2)}M`} icon={TrendingUp} accent="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Reports by Type" subtitle="Decision report distribution">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byType} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={110} />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Decision Outcomes" subtitle="Approval status split">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byOutcome} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                {byOutcome.map((e) => (
                  <Cell key={e.name} fill={e.name === "approved" || e.name === "actioned" ? "hsl(var(--chart-2))" : e.name === "rejected" ? "hsl(var(--chart-6))" : e.name === "deferred" ? "hsl(var(--chart-4))" : "hsl(var(--chart-3))"} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Priority Mix" subtitle="By priority level">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byPriority}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {byPriority.map((e) => <Cell key={e.name} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard title="Critical Decisions Required" subtitle="Awaiting executive action">
        <div className="space-y-3">
          {pendingCritical.map((r) => (
            <div key={r.id} className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{r.title}</span>
                    <StatusBadge status={r.priority} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.report_number} · {TYPE_LABEL(r.report_type)} · {r.scope}</p>
                  <p className="text-xs text-muted-foreground">Required by {r.decision_required_by || "—"} · Impact AED ${(r.financial_impact || 0).toLocaleString()}</p>
                </div>
                <span className="text-xs font-medium text-destructive">Action needed</span>
              </div>
              {r.summary && <p className="text-sm text-foreground mt-2">{r.summary}</p>}
            </div>
          ))}
          {pendingCritical.length === 0 && <p className="py-8 text-center text-muted-foreground">No critical decisions pending. 🎉</p>}
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------- Reports tab ---------------- */
function ReportsTab({ items, loading, onReload }) {
  const { user } = useAuth();
  const canManage = canManagePlatform(user);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [selected, setSelected] = useState(null);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [form, setForm] = useState({
    title: "", report_type: "performance_review", period: "2026-07", scope: "All stores",
    summary: "", findings: "", recommendations: "", financial_impact: "",
    confidence_level: "medium", priority: "medium", decision_required_by: "",
  });

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (type !== "all" && i.report_type !== type) return false;
      if (outcome !== "all" && i.decision_outcome !== outcome) return false;
      if (q) {
        const s = q.toLowerCase();
        if (![i.title, i.report_number, i.scope].some((f) => (f || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [items, q, type, outcome]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const findings = form.findings.split("\n").map((s) => s.trim()).filter(Boolean);
      const recs = form.recommendations.split("\n").map((s) => s.trim()).filter(Boolean);
      await base44.entities.DecisionReport.create({
        report_number: `DMR-${Date.now().toString().slice(-6)}`,
        title: form.title,
        report_type: form.report_type,
        period: form.period,
        scope: form.scope,
        summary: form.summary,
        key_findings: findings,
        recommendations: recs,
        financial_impact: Number(form.financial_impact) || 0,
        impact_currency: "AED",
        confidence_level: form.confidence_level,
        priority: form.priority,
        decision_required_by: form.decision_required_by,
        prepared_by: user?.full_name || user?.email,
        decision_outcome: "pending",
        status: "submitted",
      });
      toast.success("Decision report created");
      setShowForm(false);
      setForm({ ...form, title: "", summary: "", findings: "", recommendations: "", financial_impact: "", decision_required_by: "" });
      onReload();
    } catch { toast.error("Failed to create report"); }
  };

  const decide = async (r, outcome) => {
    try {
      await base44.entities.DecisionReport.update(r.id, {
        decision_outcome: outcome,
        decision_date: new Date().toISOString(),
        decision_maker: user?.full_name || user?.email,
        decision_notes: decisionNotes || r.decision_notes,
        status: "decided",
      });
      toast.success(`Decision recorded: ${outcome}`);
      setDecisionNotes("");
      setSelected(null);
      onReload();
    } catch { toast.error("Decision failed"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search title / scope…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {REPORT_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL(t)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={outcome} onValueChange={setOutcome}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All outcomes</SelectItem>
              {OUTCOMES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {canManage && <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Report</Button>}
      </div>

      {showForm && canManage && (
        <SectionCard title="New Decision Report" subtitle="Executive decision support">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Input placeholder="Report title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="col-span-2 md:col-span-3 lg:col-span-4" />
            <Select value={form.report_type} onValueChange={(v) => setForm({ ...form, report_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REPORT_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL(t)}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Period e.g. 2026-07" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} />
            <Input placeholder="Scope" value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} />
            <Input placeholder="Financial impact (AED)" type="number" value={form.financial_impact} onChange={(e) => setForm({ ...form, financial_impact: e.target.value })} />
            <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.confidence_level} onValueChange={(v) => setForm({ ...form, confidence_level: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CONFIDENCE.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Required by (date)" type="date" value={form.decision_required_by} onChange={(e) => setForm({ ...form, decision_required_by: e.target.value })} />
            <Textarea placeholder="Executive summary…" required value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="col-span-2 md:col-span-3 lg:col-span-4" rows={2} />
            <Textarea placeholder="Key findings (one per line)" value={form.findings} onChange={(e) => setForm({ ...form, findings: e.target.value })} className="col-span-2 md:col-span-3 lg:col-span-2" rows={3} />
            <Textarea placeholder="Recommendations (one per line)" value={form.recommendations} onChange={(e) => setForm({ ...form, recommendations: e.target.value })} className="col-span-2 md:col-span-3 lg:col-span-2" rows={3} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3 max-h-[640px] overflow-y-auto">
          {filtered.map((r) => (
            <button
              key={r.id}
              onClick={() => { setSelected(r); setDecisionNotes(""); }}
              className={`w-full text-left rounded-lg border p-4 transition-colors ${selected?.id === r.id ? "border-primary bg-primary/5" : "hover:bg-muted/40"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm">{r.title}</span>
                <StatusBadge status={r.priority} />
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{r.report_number} · {TYPE_LABEL(r.report_type)}</p>
              <p className="text-xs text-muted-foreground">{r.scope} · {r.period}</p>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge status={r.decision_outcome} />
                <span className="text-xs text-muted-foreground">AED ${(r.financial_impact || 0).toLocaleString()}</span>
              </div>
            </button>
          ))}
          {!loading && filtered.length === 0 && <p className="py-8 text-center text-muted-foreground">No reports match the filters.</p>}
        </div>

        <div className="lg:col-span-2">
          {selected ? (
            <SectionCard
              title={selected.title}
              subtitle={`${selected.report_number} · ${TYPE_LABEL(selected.report_type)} · ${selected.period}`}
              action={<StatusBadge status={selected.decision_outcome} />}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div><span className="text-xs uppercase text-muted-foreground">Scope</span><p className="font-medium">{selected.scope}</p></div>
                  <div><span className="text-xs uppercase text-muted-foreground">Priority</span><p><StatusBadge status={selected.priority} /></p></div>
                  <div><span className="text-xs uppercase text-muted-foreground">Confidence</span><p className="font-medium capitalize">{selected.confidence_level}</p></div>
                  <div><span className="text-xs uppercase text-muted-foreground">Required by</span><p className="font-medium">{selected.decision_required_by || "—"}</p></div>
                </div>

                <div>
                  <span className="text-xs uppercase text-muted-foreground">Executive Summary</span>
                  <p className="text-sm mt-1">{selected.summary}</p>
                </div>

                {selected.key_findings?.length > 0 && (
                  <div>
                    <span className="text-xs uppercase text-muted-foreground flex items-center gap-1"><Lightbulb className="h-3 w-3" /> Key Findings</span>
                    <ul className="mt-1 space-y-1 text-sm list-disc pl-5">
                      {selected.key_findings.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  </div>
                )}

                {selected.recommendations?.length > 0 && (
                  <div>
                    <span className="text-xs uppercase text-muted-foreground flex items-center gap-1"><Gavel className="h-3 w-3" /> Recommendations</span>
                    <ul className="mt-1 space-y-1 text-sm list-disc pl-5">
                      {selected.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}

                <div className="flex items-center justify-between rounded-lg bg-muted/40 p-3">
                  <div>
                    <span className="text-xs uppercase text-muted-foreground">Estimated Financial Impact</span>
                    <p className="text-lg font-semibold sac-kpi-num">AED ${(selected.financial_impact || 0).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs uppercase text-muted-foreground">Prepared by</span>
                    <p className="text-sm font-medium">{selected.prepared_by}</p>
                  </div>
                </div>

                {selected.decision_outcome !== "pending" ? (
                  <div className="rounded-lg border p-3">
                    <span className="text-xs uppercase text-muted-foreground">Decision</span>
                    <p className="text-sm font-medium mt-1">{selected.decision_maker} · {selected.decision_outcome} on {selected.decision_date ? new Date(selected.decision_date).toLocaleDateString() : "—"}</p>
                    {selected.decision_notes && <p className="text-sm text-muted-foreground mt-1">{selected.decision_notes}</p>}
                  </div>
                ) : canManage ? (
                  <div className="space-y-3 rounded-lg border p-3">
                    <span className="text-xs uppercase text-muted-foreground">Record Decision</span>
                    <Textarea placeholder="Decision notes…" value={decisionNotes} onChange={(e) => setDecisionNotes(e.target.value)} rows={2} />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => decide(selected, "approved")}><CheckCircle2 className="h-4 w-4 mr-1.5" /> Approve</Button>
                      <Button size="sm" variant="destructive" onClick={() => decide(selected, "rejected")}><XCircle className="h-4 w-4 mr-1.5" /> Reject</Button>
                      <Button size="sm" variant="outline" onClick={() => decide(selected, "deferred")}><Clock className="h-4 w-4 mr-1.5" /> Defer</Button>
                      <Button size="sm" variant="outline" onClick={() => decide(selected, "actioned")}><Send className="h-4 w-4 mr-1.5" /> Actioned</Button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border p-3 text-sm text-muted-foreground">Awaiting executive decision.</div>
                )}
              </div>
            </SectionCard>
          ) : (
            <SectionCard title="Report Detail" subtitle="Select a report to view">
              <p className="py-12 text-center text-muted-foreground">Choose a report from the list to review findings, recommendations and record a decision.</p>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function DecisionReports() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setItems(await base44.entities.DecisionReport.list("-updated_date", 200)); }
    catch { toast.error("Could not load decision reports"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
          <FileBarChart2 className="h-6 w-6 text-chart-1" /> Executive Decision Reports
        </h1>
        <p className="text-sm text-muted-foreground">Decision-support reports with findings, recommendations and executive approval tracking.</p>
      </div>
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview"><FileBarChart2 className="h-4 w-4 mr-1.5" /> Overview</TabsTrigger>
          <TabsTrigger value="reports"><Gavel className="h-4 w-4 mr-1.5" /> Reports & Decisions</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6"><OverviewTab items={items} /></TabsContent>
        <TabsContent value="reports" className="mt-6"><ReportsTab items={items} loading={loading} onReload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}