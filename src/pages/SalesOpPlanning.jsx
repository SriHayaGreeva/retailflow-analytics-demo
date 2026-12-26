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
  LineChart, Line, Legend
} from "recharts";
import { CalendarClock, Plus, RefreshCw, Send, TrendingUp, Target, GitCompareArrows, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { useDataScope } from "@/hooks/useDataScope";

const REGIONS = ["North", "South", "East", "West", "Central"];
const CATEGORIES = ["Beverages", "Snacks", "Dairy", "Bakery", "Household", "Personal Care"];
const PERIODS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

function calcVariance(forecast, actual) {
  const v = (actual || 0) - (forecast || 0);
  const pct = forecast ? Math.round((v / forecast) * 100) : 0;
  return { variance: v, variance_pct: pct };
}

/* ---------------- Overview tab ---------------- */
function OverviewTab({ items }) {
  const totals = useMemo(() => {
    const forecast = items.reduce((s, i) => s + (i.sales_forecast || 0), 0);
    const actual = items.reduce((s, i) => s + (i.actual_sales || 0), 0);
    const production = items.reduce((s, i) => s + (i.production_plan || 0), 0);
    const forecastValue = items.reduce((s, i) => s + (i.forecast_value || 0), 0);
    const approved = items.filter((i) => i.status === "approved").length;
    const pending = items.filter((i) => i.status === "submitted" || i.status === "in_review").length;
    return { forecast, actual, production, forecastValue, approved, pending };
  }, [items]);

  const byCategory = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((c) => (map[c] = { category: c, forecast: 0, actual: 0 }));
    items.forEach((i) => {
      if (!map[i.product_category]) map[i.product_category] = { category: i.product_category, forecast: 0, actual: 0 };
      map[i.product_category].forecast += i.sales_forecast || 0;
      map[i.product_category].actual += i.actual_sales || 0;
    });
    return Object.values(map);
  }, [items]);

  const byPeriod = useMemo(() => {
    const map = {};
    items.forEach((i) => {
      if (!map[i.plan_period]) map[i.plan_period] = { period: i.plan_period, forecast: 0, actual: 0 };
      map[i.plan_period].forecast += i.sales_forecast || 0;
      map[i.plan_period].actual += i.actual_sales || 0;
    });
    return Object.values(map).sort((a, b) => a.period.localeCompare(b.period));
  }, [items]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Forecast" value={totals.forecast.toLocaleString()} unit="units" icon={TrendingUp} accent="primary" />
        <KpiTile label="Actual Sales" value={totals.actual.toLocaleString()} unit="units" icon={Target} accent="green" />
        <KpiTile label="Forecast Value" value={`AED ${(totals.forecastValue / 1e6).toFixed(2)}M`} icon={CalendarClock} accent="purple" />
        <KpiTile label="Pending Review" value={totals.pending} trend={`${totals.approved} approved`} trendDir="up" icon={ClipboardList} accent="accent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Forecast vs Actual" subtitle="By product category (units)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="forecast" name="Forecast" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Production Plan" subtitle="Planned replenishment">
          <div className="flex flex-col items-center justify-center h-[300px]">
            <GitCompareArrows className="h-10 w-10 text-chart-5 mb-3" />
            <p className="text-3xl font-semibold sac-kpi-num">{totals.production.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">planned production units</p>
            <p className="text-xs text-muted-foreground mt-3 text-center">Coverage ratio: {totals.forecast ? Math.round((totals.production / totals.forecast) * 100) : 0}%</p>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Forecast vs Actual Trend" subtitle="By planning period">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={byPeriod}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="forecast" name="Forecast" stroke="hsl(var(--chart-1))" strokeWidth={2} />
            <Line type="monotone" dataKey="actual" name="Actual" stroke="hsl(var(--chart-3))" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </SectionCard>
    </div>
  );
}

/* ---------------- Plan Inputs tab ---------------- */
function InputsTab({ items, loading, onReload }) {
  const { user } = useAuth();
  const canManage = canManagePlatform(user);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState("all");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState({
    plan_period: "2026-08", store_code: "", store_name: "", region: "Central",
    product_category: "Beverages", sales_forecast: "", actual_sales: "",
    production_plan: "", inventory_target: "", unit_price: "", owner: "", comments: "",
  });

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (period !== "all" && i.plan_period !== period) return false;
      if (status !== "all" && i.status !== status) return false;
      if (q) {
        const s = q.toLowerCase();
        if (![i.store_name, i.store_code, i.product_category].some((f) => (f || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [items, q, period, status]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const forecast = Number(form.sales_forecast) || 0;
      const actual = Number(form.actual_sales) || 0;
      const price = Number(form.unit_price) || 0;
      const { variance, variance_pct } = calcVariance(forecast, actual);
      await base44.entities.SalesOpPlan.create({
        plan_period: form.plan_period,
        store_code: form.store_code,
        store_name: form.store_name,
        region: form.region,
        product_category: form.product_category,
        sales_forecast: forecast,
        actual_sales: actual,
        production_plan: Number(form.production_plan) || 0,
        inventory_target: Number(form.inventory_target) || 0,
        unit_price: price,
        forecast_value: forecast * price,
        variance,
        variance_pct,
        status: "draft",
        owner: form.owner || user?.full_name || user?.email,
        comments: form.comments,
      });
      toast.success("S&OP input created");
      setShowForm(false);
      setForm({ ...form, store_code: "", store_name: "", sales_forecast: "", actual_sales: "", production_plan: "", inventory_target: "", unit_price: "", comments: "" });
      onReload();
    } catch { toast.error("Failed to create S&OP input"); }
  };

  const submitPlan = async (p) => {
    try {
      await base44.entities.SalesOpPlan.update(p.id, { status: "submitted" });
      toast.success("Plan submitted for review");
      onReload();
    } catch { toast.error("Submission failed"); }
  };

  const approve = async (p) => {
    try {
      await base44.entities.SalesOpPlan.update(p.id, { status: "approved" });
      toast.success("Plan approved");
      onReload();
    } catch { toast.error("Approval failed"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search store / category…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All periods</SelectItem>
              {PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="in_review">In review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="revised">Revised</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {canManage && <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Input</Button>}
      </div>

      {showForm && canManage && (
        <SectionCard title="New S&OP Input" subtitle="Sales & operational planning">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Select value={form.plan_period} onValueChange={(v) => setForm({ ...form, plan_period: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Store code" required value={form.store_code} onChange={(e) => setForm({ ...form, store_code: e.target.value })} />
            <Input placeholder="Store name" required value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
            <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={form.product_category} onValueChange={(v) => setForm({ ...form, product_category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Sales forecast" type="number" required value={form.sales_forecast} onChange={(e) => setForm({ ...form, sales_forecast: e.target.value })} />
            <Input placeholder="Actual sales" type="number" value={form.actual_sales} onChange={(e) => setForm({ ...form, actual_sales: e.target.value })} />
            <Input placeholder="Production plan" type="number" value={form.production_plan} onChange={(e) => setForm({ ...form, production_plan: e.target.value })} />
            <Input placeholder="Inventory target" type="number" value={form.inventory_target} onChange={(e) => setForm({ ...form, inventory_target: e.target.value })} />
            <Input placeholder="Unit price" type="number" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} />
            <Input placeholder="Owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
            <Textarea placeholder="Comments…" value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} className="col-span-2 md:col-span-3 lg:col-span-4" rows={2} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title="S&OP Plan Inputs" subtitle={`${filtered.length} entries`}>
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium">Store</th>
                <th className="px-5 py-2 font-medium">Category</th>
                <th className="px-5 py-2 font-medium text-right">Forecast</th>
                <th className="px-5 py-2 font-medium text-right">Actual</th>
                <th className="px-5 py-2 font-medium text-right">Variance</th>
                <th className="px-5 py-2 font-medium text-right">Production</th>
                <th className="px-5 py-2 font-medium">Status</th>
                {canManage && <th className="px-5 py-2 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5 font-medium">{i.plan_period}</td>
                  <td className="px-5 py-2.5"><div className="font-medium">{i.store_name}</div><div className="text-xs text-muted-foreground">{i.store_code} · {i.region}</div></td>
                  <td className="px-5 py-2.5">{i.product_category}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(i.sales_forecast || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(i.actual_sales || 0).toLocaleString()}</td>
                  <td className={`px-5 py-2.5 text-right sac-kpi-num ${(i.variance_pct || 0) < 0 ? "text-destructive" : "text-chart-2"}`}>
                    {(i.variance_pct || 0) > 0 ? "+" : ""}{i.variance_pct || 0}%
                  </td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(i.production_plan || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={i.status} /></td>
                  {canManage && (
                    <td className="px-5 py-2.5 text-right">
                      {i.status === "draft" && <Button size="sm" variant="outline" onClick={() => submitPlan(i)}><Send className="h-3.5 w-3.5 mr-1" /> Submit</Button>}
                      {(i.status === "submitted" || i.status === "in_review") && <Button size="sm" onClick={() => approve(i)}>Approve</Button>}
                      {(i.status === "approved" || i.status === "revised") && <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  )}
                </tr>
              ))}
              {!loading && filtered.length === 0 && <tr><td colSpan={canManage ? 9 : 8} className="px-5 py-8 text-center text-muted-foreground">No S&OP inputs match the filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function SalesOpPlanning() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { scope, isScoped, label } = useDataScope();

  const load = async () => {
    setLoading(true);
    try {
      const data = scope
        ? await base44.entities.SalesOpPlan.filter(scope, "-updated_date", 200)
        : await base44.entities.SalesOpPlan.list("-updated_date", 200);
      setItems(data);
    }
    catch { toast.error("Could not load S&OP plans"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [JSON.stringify(scope)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
          <CalendarClock className="h-6 w-6 text-chart-1" /> Sales & Operational Planning
        </h1>
        <p className="text-sm text-muted-foreground">
          Demand forecasts, production plans and forecast-vs-actual variance across the retail network.
          {isScoped && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Scope: {label}</span>}
        </p>
      </div>
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview"><TrendingUp className="h-4 w-4 mr-1.5" /> Overview</TabsTrigger>
          <TabsTrigger value="inputs"><ClipboardList className="h-4 w-4 mr-1.5" /> Plan Inputs</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6"><OverviewTab items={items} /></TabsContent>
        <TabsContent value="inputs" className="mt-6"><InputsTab items={items} loading={loading} onReload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}