import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { canManagePlatform } from "@/lib/auth";
import { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { toast } from "sonner";

const REGIONS = ["North", "South", "East", "West", "Central"];
const PERIODS = ["2026-05", "2026-06", "2026-07"];

export default function ScorecardsTab({ scorecards, loading, onReload }) {
  const { user } = useAuth();
  const canManage = canManagePlatform(user);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState("all");
  const [form, setForm] = useState({
    store_code: "", store_name: "", region: "Central", period: "2026-07",
    sales_amount: "", sales_target: "", transaction_count: "", footfall: "",
    avg_basket_size: "", conversion_rate: "", labor_cost: "", shrinkage_pct: "",
    inventory_turns: "", nps_score: "", manager: "",
  });

  const filtered = useMemo(() => {
    return scorecards.filter((s) => {
      if (period !== "all" && s.period !== period) return false;
      if (q) {
        const x = q.toLowerCase();
        if (![s.store_name, s.store_code].some((f) => (f || "").toLowerCase().includes(x))) return false;
      }
      return true;
    }).sort((a, b) => b.period.localeCompare(a.period));
  }, [scorecards, q, period]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await base44.entities.StoreScorecard.create({
        store_code: form.store_code, store_name: form.store_name, region: form.region, period: form.period,
        sales_amount: Number(form.sales_amount) || 0, sales_target: Number(form.sales_target) || 0,
        transaction_count: Number(form.transaction_count) || 0, footfall: Number(form.footfall) || 0,
        avg_basket_size: Number(form.avg_basket_size) || 0, conversion_rate: Number(form.conversion_rate) || 0,
        labor_cost: Number(form.labor_cost) || 0, shrinkage_pct: Number(form.shrinkage_pct) || 0,
        inventory_turns: Number(form.inventory_turns) || 0, nps_score: Number(form.nps_score) || 0,
        currency: "AED", manager: form.manager || user?.full_name || user?.email, status: "open",
      });
      toast.success("Scorecard created");
      setShowForm(false);
      setForm({ ...form, store_code: "", store_name: "", sales_amount: "", sales_target: "", transaction_count: "", footfall: "", avg_basket_size: "", conversion_rate: "", labor_cost: "", shrinkage_pct: "", inventory_turns: "", nps_score: "" });
      onReload();
    } catch { toast.error("Failed to create scorecard"); }
  };

  const closeScorecard = async (s) => {
    try {
      await base44.entities.StoreScorecard.update(s.id, { status: "closed" });
      toast.success("Scorecard closed");
      onReload();
    } catch { toast.error("Update failed"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search store…" value={q} onChange={(e) => setQ(e.target.value)} className="w-56" />
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All periods</SelectItem>
              {PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {canManage && <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Scorecard</Button>}
      </div>

      {showForm && canManage && (
        <SectionCard title="New Store Scorecard" subtitle="Monthly store performance metrics">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Input placeholder="Store code" required value={form.store_code} onChange={(e) => setForm({ ...form, store_code: e.target.value })} />
            <Input placeholder="Store name" required value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
            <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.period} onValueChange={(v) => setForm({ ...form, period: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Sales amount" type="number" value={form.sales_amount} onChange={(e) => setForm({ ...form, sales_amount: e.target.value })} />
            <Input placeholder="Sales target" type="number" value={form.sales_target} onChange={(e) => setForm({ ...form, sales_target: e.target.value })} />
            <Input placeholder="Transactions" type="number" value={form.transaction_count} onChange={(e) => setForm({ ...form, transaction_count: e.target.value })} />
            <Input placeholder="Footfall" type="number" value={form.footfall} onChange={(e) => setForm({ ...form, footfall: e.target.value })} />
            <Input placeholder="Avg basket" type="number" value={form.avg_basket_size} onChange={(e) => setForm({ ...form, avg_basket_size: e.target.value })} />
            <Input placeholder="Conversion %" type="number" value={form.conversion_rate} onChange={(e) => setForm({ ...form, conversion_rate: e.target.value })} />
            <Input placeholder="Labor cost" type="number" value={form.labor_cost} onChange={(e) => setForm({ ...form, labor_cost: e.target.value })} />
            <Input placeholder="Shrinkage %" type="number" value={form.shrinkage_pct} onChange={(e) => setForm({ ...form, shrinkage_pct: e.target.value })} />
            <Input placeholder="Inventory turns" type="number" value={form.inventory_turns} onChange={(e) => setForm({ ...form, inventory_turns: e.target.value })} />
            <Input placeholder="NPS score" type="number" value={form.nps_score} onChange={(e) => setForm({ ...form, nps_score: e.target.value })} />
            <Input placeholder="Manager" value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title="Store Scorecards" subtitle={`${filtered.length} entries`}>
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">Store</th>
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium text-right">Sales</th>
                <th className="px-5 py-2 font-medium text-right">Target</th>
                <th className="px-5 py-2 font-medium text-right">Attain</th>
                <th className="px-5 py-2 font-medium text-right">Txn</th>
                <th className="px-5 py-2 font-medium text-right">Basket</th>
                <th className="px-5 py-2 font-medium text-right">Conv</th>
                <th className="px-5 py-2 font-medium text-right">NPS</th>
                <th className="px-5 py-2 font-medium">Status</th>
                {canManage && <th className="px-5 py-2 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const attain = s.sales_target ? Math.round((s.sales_amount / s.sales_target) * 100) : 0;
                return (
                  <tr key={s.id} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-2.5"><div className="font-medium">{s.store_name}</div><div className="text-xs text-muted-foreground">{s.store_code} · {s.region}</div></td>
                    <td className="px-5 py-2.5">{s.period}</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num">AED ${(s.sales_amount || 0).toLocaleString()}</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num text-muted-foreground">AED ${(s.sales_target || 0).toLocaleString()}</td>
                    <td className={`px-5 py-2.5 text-right sac-kpi-num font-medium ${attain >= 100 ? "text-chart-2" : attain >= 85 ? "text-accent" : "text-destructive"}`}>{attain}%</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num">{(s.transaction_count || 0).toLocaleString()}</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num">${(s.avg_basket_size || 0).toFixed(2)}</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num">{(s.conversion_rate || 0).toFixed(1)}%</td>
                    <td className="px-5 py-2.5 text-right sac-kpi-num">{s.nps_score || 0}</td>
                    <td className="px-5 py-2.5"><StatusBadge status={s.status} /></td>
                    {canManage && (
                      <td className="px-5 py-2.5 text-right">
                        {s.status === "open" && <Button size="sm" variant="outline" onClick={() => closeScorecard(s)}>Close</Button>}
                        {s.status === "closed" && <span className="text-xs text-muted-foreground">—</span>}
                      </td>
                    )}
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && <tr><td colSpan={canManage ? 11 : 10} className="px-5 py-8 text-center text-muted-foreground">No scorecards match the filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}