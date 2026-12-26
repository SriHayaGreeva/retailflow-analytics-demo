import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { canManagePlatform } from "@/lib/auth";
import { useDataScope } from "@/hooks/useDataScope";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { Package, Plus, RefreshCw, AlertTriangle, Boxes, Store, TrendingDown } from "lucide-react";
import { toast } from "sonner";

const REGIONS = ["North", "South", "East", "West", "Central"];
const CATEGORIES = ["Beverages", "Snacks", "Dairy", "Bakery", "Household", "Personal Care"];
const STATUS_COLORS = {
  in_stock: "hsl(var(--chart-2))",
  low_stock: "hsl(var(--chart-3))",
  out_of_stock: "hsl(var(--chart-6))",
  overstock: "hsl(var(--chart-4))",
};

function computeStatus(q, reorder, max) {
  if (q <= 0) return "out_of_stock";
  if (q <= reorder) return "low_stock";
  if (max && q >= max) return "overstock";
  return "in_stock";
}

/* ---------------- Overview tab ---------------- */
function OverviewTab({ items }) {
  const totals = useMemo(() => {
    const totalUnits = items.reduce((s, i) => s + (i.stock_quantity || 0), 0);
    const totalValue = items.reduce((s, i) => s + (i.stock_value || 0), 0);
    const low = items.filter((i) => i.stock_status === "low_stock").length;
    const out = items.filter((i) => i.stock_status === "out_of_stock").length;
    const over = items.filter((i) => i.stock_status === "overstock").length;
    const stores = new Set(items.map((i) => i.store_code)).size;
    return { totalUnits, totalValue, low, out, over, stores };
  }, [items]);

  const byRegion = useMemo(() => {
    const map = {};
    REGIONS.forEach((r) => (map[r] = { region: r, units: 0, value: 0 }));
    items.forEach((i) => {
      if (!map[i.region]) map[i.region] = { region: i.region, units: 0, value: 0 };
      map[i.region].units += i.stock_quantity || 0;
      map[i.region].value += i.stock_value || 0;
    });
    return Object.values(map);
  }, [items]);

  const byStatus = useMemo(() => {
    const map = { in_stock: 0, low_stock: 0, out_of_stock: 0, overstock: 0 };
    items.forEach((i) => { if (map[i.stock_status] !== undefined) map[i.stock_status]++; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [items]);

  const byCategory = useMemo(() => {
    const map = {};
    items.forEach((i) => {
      const c = i.material_category || "Other";
      map[c] = (map[c] || 0) + (i.stock_value || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [items]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Stock Units" value={totals.totalUnits.toLocaleString()} icon={Boxes} accent="primary" />
        <KpiTile label="Stock Value" value={`AED ${(totals.totalValue / 1e6).toFixed(2)}M`} icon={Package} accent="green" />
        <KpiTile label="Low / Out of Stock" value={totals.low + totals.out} trend={`${totals.out} stock-outs`} trendDir="down" icon={AlertTriangle} accent="red" />
        <KpiTile label="Stores Tracked" value={totals.stores} icon={Store} accent="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Stock by Region" subtitle="Units per region" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byRegion}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="region" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="units" name="Units" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="value" name="Value (AED)" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Stock Health" subtitle="Status distribution">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={byStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                {byStatus.map((e) => (
                  <Cell key={e.name} fill={STATUS_COLORS[e.name]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard title="Stock Value by Category" subtitle="FMCG category breakdown (AED)">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={byCategory} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" width={90} />
            <Tooltip />
            <Bar dataKey="value" fill="hsl(var(--chart-3))" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </SectionCard>
    </div>
  );
}

/* ---------------- Register tab ---------------- */
function RegisterTab({ items, loading, onReload }) {
  const { user } = useAuth();
  const canManage = canManagePlatform(user);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("all");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState({
    store_code: "", store_name: "", region: "Central", material_code: "",
    material_name: "", material_category: "Beverages", uom: "EA",
    stock_quantity: "", reorder_point: "", max_stock: "", unit_cost: "", owner: "",
  });

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (region !== "all" && i.region !== region) return false;
      if (status !== "all" && i.stock_status !== status) return false;
      if (q) {
        const s = q.toLowerCase();
        if (![i.store_name, i.store_code, i.material_name, i.material_code].some((f) => (f || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [items, q, region, status]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const qty = Number(form.stock_quantity) || 0;
      const reorder = Number(form.reorder_point) || 0;
      const max = Number(form.max_stock) || 0;
      const unitCost = Number(form.unit_cost) || 0;
      await base44.entities.StoreInventory.create({
        store_code: form.store_code,
        store_name: form.store_name,
        region: form.region,
        material_code: form.material_code,
        material_name: form.material_name,
        material_category: form.material_category,
        uom: form.uom,
        stock_quantity: qty,
        reorder_point: reorder,
        max_stock: max,
        unit_cost: unitCost,
        stock_value: qty * unitCost,
        currency: "AED",
        stock_status: computeStatus(qty, reorder, max),
        last_count_date: new Date().toISOString().slice(0, 10),
        owner: form.owner || user?.full_name || user?.email,
      });
      toast.success("Stock entry created");
      setShowForm(false);
      setForm({ ...form, store_code: "", store_name: "", material_code: "", material_name: "", stock_quantity: "", reorder_point: "", max_stock: "", unit_cost: "" });
      onReload();
    } catch { toast.error("Failed to create stock entry"); }
  };

  const adjust = async (item, delta) => {
    try {
      const qty = Math.max(0, (item.stock_quantity || 0) + delta);
      await base44.entities.StoreInventory.update(item.id, {
        stock_quantity: qty,
        stock_value: qty * (item.unit_cost || 0),
        stock_status: computeStatus(qty, item.reorder_point || 0, item.max_stock || 0),
        last_count_date: new Date().toISOString().slice(0, 10),
      });
      toast.success("Stock adjusted");
      onReload();
    } catch { toast.error("Adjustment failed"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search store / material…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All regions</SelectItem>
              {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="in_stock">In stock</SelectItem>
              <SelectItem value="low_stock">Low stock</SelectItem>
              <SelectItem value="out_of_stock">Out of stock</SelectItem>
              <SelectItem value="overstock">Overstock</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {canManage && <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1.5" /> New Entry</Button>}
      </div>

      {showForm && canManage && (
        <SectionCard title="New Stock Entry" subtitle="Store-wise inventory">
          <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            <Input placeholder="Store code" required value={form.store_code} onChange={(e) => setForm({ ...form, store_code: e.target.value })} />
            <Input placeholder="Store name" required value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
            <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Material code" required value={form.material_code} onChange={(e) => setForm({ ...form, material_code: e.target.value })} />
            <Input placeholder="Material name" required value={form.material_name} onChange={(e) => setForm({ ...form, material_name: e.target.value })} />
            <Select value={form.material_category} onValueChange={(v) => setForm({ ...form, material_category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Quantity" type="number" required value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
            <Input placeholder="Reorder point" type="number" value={form.reorder_point} onChange={(e) => setForm({ ...form, reorder_point: e.target.value })} />
            <Input placeholder="Max stock" type="number" value={form.max_stock} onChange={(e) => setForm({ ...form, max_stock: e.target.value })} />
            <Input placeholder="Unit cost" type="number" value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: e.target.value })} />
            <Input placeholder="Owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
            <div className="col-span-2 md:col-span-3 lg:col-span-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <SectionCard title="Store-wise Stock Register" subtitle={`${filtered.length} entries`}>
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">Store</th>
                <th className="px-5 py-2 font-medium">Region</th>
                <th className="px-5 py-2 font-medium">Material</th>
                <th className="px-5 py-2 font-medium">Category</th>
                <th className="px-5 py-2 font-medium text-right">Qty</th>
                <th className="px-5 py-2 font-medium text-right">Reorder</th>
                <th className="px-5 py-2 font-medium text-right">Value</th>
                <th className="px-5 py-2 font-medium">Status</th>
                {canManage && <th className="px-5 py-2 font-medium text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5"><div className="font-medium">{i.store_name}</div><div className="text-xs text-muted-foreground">{i.store_code}</div></td>
                  <td className="px-5 py-2.5">{i.region}</td>
                  <td className="px-5 py-2.5"><div className="font-medium">{i.material_name}</div><div className="text-xs text-muted-foreground">{i.material_code}</div></td>
                  <td className="px-5 py-2.5">{i.material_category}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(i.stock_quantity || 0).toLocaleString()} <span className="text-xs text-muted-foreground">{i.uom}</span></td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num text-muted-foreground">{(i.reorder_point || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">${(i.stock_value || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={i.stock_status} /></td>
                  {canManage && (
                    <td className="px-5 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="outline" onClick={() => adjust(i, -10)} title="Issue 10"><TrendingDown className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="outline" onClick={() => adjust(i, 10)} title="Receive 10"><Plus className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {!loading && filtered.length === 0 && <tr><td colSpan={canManage ? 9 : 8} className="px-5 py-8 text-center text-muted-foreground">No stock entries match the filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function StoreInventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { scope, isScoped, label } = useDataScope();

  const load = async () => {
    setLoading(true);
    try {
      const data = scope
        ? await base44.entities.StoreInventory.filter(scope, "-updated_date", 200)
        : await base44.entities.StoreInventory.list("-updated_date", 200);
      setItems(data);
    }
    catch { toast.error("Could not load inventory"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [JSON.stringify(scope)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
          <Boxes className="h-6 w-6 text-chart-1" /> Store-wise Stock & Inventory
        </h1>
        <p className="text-sm text-muted-foreground">
          Store-level stock positions, reorder points and inventory value across the retail network.
          {isScoped && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Scope: {label}</span>}
        </p>
      </div>
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview"><Boxes className="h-4 w-4 mr-1.5" /> Overview</TabsTrigger>
          <TabsTrigger value="register"><Store className="h-4 w-4 mr-1.5" /> Store Register</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6"><OverviewTab items={items} /></TabsContent>
        <TabsContent value="register" className="mt-6"><RegisterTab items={items} loading={loading} onReload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}