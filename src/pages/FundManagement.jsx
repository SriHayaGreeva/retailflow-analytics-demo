import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { canManagePlatform, canApproveWorkflows } from "@/lib/auth";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  RadialBarChart, RadialBar, Legend
} from "recharts";
import { Wallet, Plus, RefreshCw, CheckCircle2, XCircle, Send, MessageSquare, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

/* ---------------- Budgets tab ---------------- */
function BudgetsTab() {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    fund_center: "", fund_center_name: "", commitment_item: "CI-GEN",
    fiscal_year: "2026", budget_type: "original", budget_amount: "", owner: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Budget.list("-updated_date", 100);
      setBudgets(data);
    } catch { toast.error("Could not load budgets"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const amt = Number(form.budget_amount) || 0;
      await base44.entities.Budget.create({
        ...form,
        budget_amount: amt,
        consumed_amount: 0,
        available_amount: amt,
        currency: "AED",
        status: "draft",
        availability_control: "available",
        owner: form.owner || user?.full_name || user?.email,
      });
      toast.success("Budget created");
      setShowForm(false);
      setForm({ ...form, fund_center: "", fund_center_name: "", budget_amount: "" });
      load();
    } catch { toast.error("Failed to create budget"); }
  };

  const submitForApproval = async (b) => {
    try {
      await base44.entities.Budget.update(b.id, { status: "in_approval" });
      await base44.entities.WorkflowApproval.create({
        request_number: `WF-${Date.now().toString().slice(-6)}`,
        title: `${b.budget_type} budget — ${b.fund_center_name || b.fund_center} FY${b.fiscal_year}`,
        type: b.budget_type === "transfer" ? "budget_transfer" : "budget_supplement",
        related_entity_id: b.id,
        amount: b.budget_amount,
        currency: "AED",
        requested_by: user?.id,
        requested_by_name: user?.full_name || user?.email,
        current_approver_name: "Finance Controller",
        status: "pending",
        priority: b.budget_amount > 100000 ? "high" : "medium",
        submitted_date: new Date().toISOString(),
      });
      toast.success("Budget submitted for approval");
      load();
    } catch { toast.error("Submission failed"); }
  };

  const totals = useMemo(() => ({
    budget: budgets.reduce((s, b) => s + (b.budget_amount || 0), 0),
    consumed: budgets.reduce((s, b) => s + (b.consumed_amount || 0), 0),
    available: budgets.reduce((s, b) => s + (b.available_amount || 0), 0),
    exceeded: budgets.filter((b) => b.availability_control === "exceeded" || b.availability_control === "blocked").length,
  }), [budgets]);

  const utilization = totals.budget ? Math.round((totals.consumed / totals.budget) * 100) : 0;

  const radialData = [{ name: "consumed", value: utilization, fill: "hsl(var(--chart-3))" }];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Budget" value={`AED ${(totals.budget / 1e6).toFixed(2)}M`} icon={Wallet} accent="primary" />
        <KpiTile label="Consumed" value={`AED ${(totals.consumed / 1e6).toFixed(2)}M`} trend={`${utilization}%`} trendDir="up" accent="accent" />
        <KpiTile label="Available" value={`AED ${(totals.available / 1e6).toFixed(2)}M`} icon={Wallet} accent="green" />
        <KpiTile label="AvCtl Exceeded" value={totals.exceeded} icon={AlertTriangle} accent="red" />
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Budget</Button>
      </div>

      {showForm && (
        <SectionCard title="New Budget Entry" subtitle="SAP Funds Management">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Input placeholder="Fund center code" required value={form.fund_center} onChange={(e) => setForm({ ...form, fund_center: e.target.value })} />
            <Input placeholder="Fund center name" value={form.fund_center_name} onChange={(e) => setForm({ ...form, fund_center_name: e.target.value })} />
            <Input placeholder="Owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
            <Input placeholder="Budget amount" type="number" required value={form.budget_amount} onChange={(e) => setForm({ ...form, budget_amount: e.target.value })} />
            <Select value={form.budget_type} onValueChange={(v) => setForm({ ...form, budget_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["original", "supplement", "return", "transfer", "release"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Fiscal year" value={form.fiscal_year} onChange={(e) => setForm({ ...form, fiscal_year: e.target.value })} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Budget vs Consumption" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={budgets.slice(0, 8).map((b) => ({ name: b.fund_center, budget: b.budget_amount, consumed: b.consumed_amount }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="budget" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="consumed" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
        <SectionCard title="Overall Utilization" subtitle="Availability control">
          <ResponsiveContainer width="100%" height={300}>
            <RadialBarChart innerRadius="40%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
              <RadialBar background dataKey="value" cornerRadius={6} />
              <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 28, fontWeight: 600 }}>{utilization}%</text>
            </RadialBarChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard title="Budget Register" subtitle={`${budgets.length} fund center entries`}>
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">Fund Center</th>
                <th className="px-5 py-2 font-medium">FY</th>
                <th className="px-5 py-2 font-medium">Type</th>
                <th className="px-5 py-2 font-medium text-right">Budget</th>
                <th className="px-5 py-2 font-medium text-right">Consumed</th>
                <th className="px-5 py-2 font-medium text-right">Available</th>
                <th className="px-5 py-2 font-medium">AvCtl</th>
                <th className="px-5 py-2 font-medium">Status</th>
                {canManagePlatform(user) && <th className="px-5 py-2 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {budgets.map((b) => (
                <tr key={b.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5"><div className="font-medium">{b.fund_center_name || b.fund_center}</div><div className="text-xs text-muted-foreground">{b.fund_center}</div></td>
                  <td className="px-5 py-2.5">{b.fiscal_year}</td>
                  <td className="px-5 py-2.5 capitalize">{b.budget_type}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(b.budget_amount || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num text-accent">{(b.consumed_amount || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num text-chart-2">{(b.available_amount || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={b.availability_control} /></td>
                  <td className="px-5 py-2.5"><StatusBadge status={b.status} /></td>
                  {canManagePlatform(user) && (
                    <td className="px-5 py-2.5 text-right">
                      {b.status === "draft" && <Button size="sm" variant="outline" onClick={() => submitForApproval(b)}>Submit</Button>}
                      {b.status === "in_approval" && <span className="text-xs text-muted-foreground">awaiting</span>}
                      {(b.status === "approved" || b.status === "consumed") && <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  )}
                </tr>
              ))}
              {!loading && budgets.length === 0 && <tr><td colSpan={canManagePlatform(user) ? 9 : 8} className="px-5 py-8 text-center text-muted-foreground">No budget entries yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------- Workflow Approvals tab ---------------- */
function WorkflowTab() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");

  const load = async () => {
    setLoading(true);
    try { setItems(await base44.entities.WorkflowApproval.list("-submitted_date", 100)); }
    catch { toast.error("Could not load approvals"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const decide = async (w, status) => {
    try {
      await base44.entities.WorkflowApproval.update(w.id, {
        status,
        decision_date: new Date().toISOString(),
        comments: comment || w.comments,
        current_approver_name: user?.full_name || user?.email,
      });
      if (w.related_entity_id && w.type.includes("budget")) {
        try {
          const b = await base44.entities.Budget.get(w.related_entity_id);
          if (b) await base44.entities.Budget.update(b.id, { status: status === "approved" ? "approved" : "rejected" });
        } catch { /* budget may not exist */ }
      }
      toast.success(`Workflow ${status}`);
      setComment("");
      load();
    } catch { toast.error("Decision failed"); }
  };

  const canApprove = canApproveWorkflows(user);
  const pending = items.filter((w) => w.status === "pending");
  const resolved = items.filter((w) => w.status === "approved" || w.status === "rejected");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiTile label="Pending Approvals" value={pending.length} icon={RefreshCw} accent="accent" />
        <KpiTile label="Approved / Rejected" value={resolved.length} icon={CheckCircle2} accent="green" />
        <KpiTile label="Critical Priority" value={pending.filter((w) => w.priority === "critical").length} icon={AlertTriangle} accent="red" />
      </div>

      <SectionCard title="Approval Inbox" subtitle={`${pending.length} awaiting decision${canApprove ? "" : " (read-only)"}`}>
        <div className="space-y-3">
          {pending.map((w) => (
            <div key={w.id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{w.title}</span>
                    <StatusBadge status={w.priority} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{w.request_number} · {w.type.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted-foreground">Requested by {w.requested_by_name || w.requested_by} · ${(w.amount || 0).toLocaleString()}</p>
                </div>
                <span className="text-xs text-muted-foreground">Submitted {w.submitted_date ? new Date(w.submitted_date).toLocaleDateString() : "—"}</span>
              </div>
              {canApprove && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Input placeholder="Add comment…" value={comment} onChange={(e) => setComment(e.target.value)} className="flex-1 min-w-[200px]" />
                  <Button size="sm" onClick={() => decide(w, "approved")}><CheckCircle2 className="h-4 w-4 mr-1.5" /> Approve</Button>
                  <Button size="sm" variant="destructive" onClick={() => decide(w, "rejected")}><XCircle className="h-4 w-4 mr-1.5" /> Reject</Button>
                </div>
              )}
            </div>
          ))}
          {!loading && pending.length === 0 && <p className="py-8 text-center text-muted-foreground">No pending approvals. 🎉</p>}
        </div>
      </SectionCard>

      <SectionCard title="History" subtitle="Resolved workflows">
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">
              <th className="px-5 py-2 font-medium">Request</th>
              <th className="px-5 py-2 font-medium">Type</th>
              <th className="px-5 py-2 font-medium">Requested by</th>
              <th className="px-5 py-2 font-medium text-right">Amount</th>
              <th className="px-5 py-2 font-medium">Outcome</th>
            </tr></thead>
            <tbody>
              {resolved.map((w) => (
                <tr key={w.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5"><div className="font-medium">{w.request_number}</div><div className="text-xs text-muted-foreground">{w.title}</div></td>
                  <td className="px-5 py-2.5 capitalize">{w.type.replace(/_/g, " ")}</td>
                  <td className="px-5 py-2.5">{w.requested_by_name}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">${(w.amount || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={w.status} /></td>
                </tr>
              ))}
              {!loading && resolved.length === 0 && <tr><td colSpan={5} className="px-5 py-6 text-center text-muted-foreground">No resolved workflows.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------- Collaboration tab ---------------- */
function CollaborationTab() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("fund_management");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setMessages(await base44.entities.CollaborationMessage.list("-created_date", 100)); }
    catch { toast.error("Could not load messages"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const mentions = (text.match(/@(\w+)/g) || []).map((m) => m.slice(1));
      await base44.entities.CollaborationMessage.create({
        thread_topic: topic,
        module: topic === "group_reporting" ? "group_reporting" : "fund_management",
        author_id: user?.id,
        author_name: user?.full_name || user?.email,
        author_role: user?.role,
        message: text.trim(),
        mentions,
      });
      setText("");
      load();
    } catch { toast.error("Could not send message"); }
  };

  return (
    <div className="space-y-6">
      <SectionCard title="Collaboration" subtitle="Team discussions across Group Reporting & Fund Management modules">
        <div className="rounded-lg border bg-muted/30 p-4 max-h-[460px] overflow-y-auto space-y-3">
          {messages.map((m) => (
            <div key={m.id} className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {m.author_name?.charAt(0) || "?"}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{m.author_name}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.author_role?.replace(/_/g, " ")}</span>
                  <span className="text-[10px] text-muted-foreground">{m.created_date ? new Date(m.created_date).toLocaleString() : ""}</span>
                </div>
                <p className="text-sm text-foreground mt-0.5">{m.message}</p>
                <span className="text-[10px] text-muted-foreground">#{m.thread_topic.replace(/_/g, " ")}</span>
              </div>
            </div>
          ))}
          {!loading && messages.length === 0 && <p className="py-8 text-center text-muted-foreground">No messages yet. Start the conversation.</p>}
        </div>
      </SectionCard>

      <SectionCard title="Post a message" subtitle="Use @mention to notify a teammate">
        <form onSubmit={send} className="space-y-3">
          <Select value={topic} onValueChange={setTopic}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="fund_management">Fund Management</SelectItem>
              <SelectItem value="group_reporting">Group Reporting</SelectItem>
              <SelectItem value="general">General</SelectItem>
            </SelectContent>
          </Select>
          <Textarea placeholder="Type your message… use @name to mention" value={text} onChange={(e) => setText(e.target.value)} rows={3} />
          <div className="flex justify-end">
            <Button type="submit"><Send className="h-4 w-4 mr-1.5" /> Send</Button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function FundManagement() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
          <Wallet className="h-6 w-6 text-chart-1" /> SAP Funds Management
        </h1>
        <p className="text-sm text-muted-foreground">Budgets, availability control, workflow approvals and team collaboration.</p>
      </div>
      <Tabs defaultValue="budgets">
        <TabsList>
          <TabsTrigger value="budgets"><Wallet className="h-4 w-4 mr-1.5" /> Budgets</TabsTrigger>
          <TabsTrigger value="approvals"><CheckCircle2 className="h-4 w-4 mr-1.5" /> Workflow Approvals</TabsTrigger>
          <TabsTrigger value="collab"><MessageSquare className="h-4 w-4 mr-1.5" /> Collaboration</TabsTrigger>
        </TabsList>
        <TabsContent value="budgets" className="mt-6"><BudgetsTab /></TabsContent>
        <TabsContent value="approvals" className="mt-6"><WorkflowTab /></TabsContent>
        <TabsContent value="collab" className="mt-6"><CollaborationTab /></TabsContent>
      </Tabs>
    </div>
  );
}