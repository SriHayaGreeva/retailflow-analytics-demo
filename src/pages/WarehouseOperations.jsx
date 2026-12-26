import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, Cell } from "recharts";
import { Warehouse, Loader2, PackageCheck, Truck, Clock, Zap } from "lucide-react";
import { useDataScope } from "@/hooks/useDataScope";

const REGIONS = ["all", "North", "South", "East", "West", "Central"];
const fmt = (v) => "AED " + (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : Math.round(v).toLocaleString());

export default function WarehouseOperations() {
  const [ops, setOps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState("all");
  const { scope, isScoped, label } = useDataScope();

  useEffect(() => {
    (async () => {
      try {
        const data = scope
          ? await base44.entities.WarehouseOperation.filter(scope, "-updated_date", 200)
          : await base44.entities.WarehouseOperation.list("-updated_date", 200);
        setOps(data || []);
      } catch { setOps([]); }
      finally { setLoading(false); }
    })();
  }, [JSON.stringify(scope)]);

  const filtered = useMemo(() => ops.filter((o) => region === "all" || o.region === region), [ops, region]);

  const kpis = useMemo(() => {
    const totalIn = filtered.reduce((s, o) => s + (o.inbound_volume || 0), 0);
    const totalOut = filtered.reduce((s, o) => s + (o.outbound_volume || 0), 0);
    const avgFill = filtered.length ? Math.round(filtered.reduce((s, o) => s + (o.fill_rate || 0), 0) / filtered.length) : 0;
    const avgCycle = filtered.length ? (filtered.reduce((s, o) => s + (o.fulfillment_cycle_time || 0), 0) / filtered.length).toFixed(1) : 0;
    const totalStock = filtered.reduce((s, o) => s + (o.stock_value || 0), 0);
    const behind = filtered.filter((o) => o.replenishment_status === "behind" || o.replenishment_status === "blocked").length;
    return { totalIn, totalOut, avgFill, avgCycle, totalStock, behind };
  }, [filtered]);

  // Volume by warehouse
  const volumeData = useMemo(() => {
    const byWh = {};
    filtered.forEach((o) => {
      const key = o.warehouse_name || o.warehouse_code;
      if (!byWh[key]) byWh[key] = { name: key, inbound: 0, outbound: 0 };
      byWh[key].inbound += o.inbound_volume || 0;
      byWh[key].outbound += o.outbound_volume || 0;
    });
    return Object.values(byWh);
  }, [filtered]);

  // Fill rate by warehouse
  const fillData = useMemo(() => {
    const byWh = {};
    filtered.forEach((o) => {
      const key = o.warehouse_name || o.warehouse_code;
      if (!byWh[key]) byWh[key] = { name: key, fillRate: 0, count: 0 };
      byWh[key].fillRate += o.fill_rate || 0;
      byWh[key].count++;
    });
    return Object.values(byWh).map((d) => ({ name: d.name, fillRate: d.count ? Math.round(d.fillRate / d.count) : 0 }));
  }, [filtered]);

  // Productivity comparison
  const productivityData = useMemo(() => {
    const byWh = {};
    filtered.forEach((o) => {
      const key = o.warehouse_name || o.warehouse_code;
      if (!byWh[key]) byWh[key] = { name: key, pick: 0, pack: 0, count: 0 };
      byWh[key].pick += o.pick_productivity || 0;
      byWh[key].pack += o.pack_productivity || 0;
      byWh[key].count++;
    });
    return Object.values(byWh).map((d) => ({
      name: d.name,
      pick: d.count ? Math.round(d.pick / d.count) : 0,
      pack: d.count ? Math.round(d.pack / d.count) : 0,
    }));
  }, [filtered]);

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Warehouse className="h-7 w-7 text-chart-1" />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Warehouse Operations</h1>
            <p className="text-sm text-muted-foreground">Inbound/outbound volumes, fill rate, fulfillment cycle time, and pick/pack productivity across 4 regional warehouses.</p>
          </div>
        </div>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="rounded-md border border-input bg-transparent px-3 py-1.5 text-sm">
          {REGIONS.map((r) => <option key={r} value={r}>{r === "all" ? "All Regions" : r}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Inbound Volume" value={kpis.totalIn.toLocaleString()} icon={PackageCheck} accent="primary" />
        <KpiTile label="Outbound Volume" value={kpis.totalOut.toLocaleString()} icon={Truck} accent="blue" />
        <KpiTile label="Avg Fill Rate" value={`${kpis.avgFill}%`} icon={Zap} accent="green" />
        <KpiTile label="Avg Cycle Time" value={`${kpis.avgCycle}h`} icon={Clock} accent="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Inbound vs Outbound Volume" subtitle="Units by warehouse">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={volumeData} margin={{ left: 0, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="inbound" name="Inbound" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="outbound" name="Outbound" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Fill Rate by Warehouse" subtitle="Order fulfillment completeness %">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={fillData} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={100} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [`${v}%`, "Fill Rate"]} />
              <Bar dataKey="fillRate" name="Fill Rate" radius={[0, 4, 4, 0]}>
                {fillData.map((d, i) => (
                  <Cell key={i} fill={d.fillRate >= 95 ? "hsl(var(--chart-2))" : d.fillRate >= 85 ? "hsl(var(--accent))" : "hsl(var(--destructive))"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>
      </div>

      <SectionCard title="Pick & Pack Productivity" subtitle="Lines / units per labor hour by warehouse">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={productivityData} margin={{ left: 0, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="pick" name="Pick (lines/hr)" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
            <Bar dataKey="pack" name="Pack (units/hr)" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </SectionCard>

      <SectionCard title="Warehouse Register" subtitle={`${filtered.length} warehouse-period records`}>
        <div className="overflow-x-auto -mx-5 max-h-[480px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card z-10">
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Warehouse</th>
                <th className="px-5 py-2 font-medium">Region</th>
                <th className="px-5 py-2 font-medium">Period</th>
                <th className="px-5 py-2 font-medium text-right">Inbound</th>
                <th className="px-5 py-2 font-medium text-right">Outbound</th>
                <th className="px-5 py-2 font-medium text-right">Fill Rate</th>
                <th className="px-5 py-2 font-medium text-right">Cycle Time</th>
                <th className="px-5 py-2 font-medium">Replenishment</th>
                <th className="px-5 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5">
                    <p className="font-medium text-foreground">{o.warehouse_name || o.warehouse_code}</p>
                    <p className="text-xs text-muted-foreground">{o.manager || "—"}</p>
                  </td>
                  <td className="px-5 py-2.5 text-xs">{o.region}</td>
                  <td className="px-5 py-2.5 text-xs">{o.period}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(o.inbound_volume || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(o.outbound_volume || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num font-medium">
                    <span className={(o.fill_rate || 0) >= 95 ? "text-chart-2" : (o.fill_rate || 0) >= 85 ? "text-accent" : "text-destructive"}>
                      {o.fill_rate || 0}%
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{o.fulfillment_cycle_time || 0}h</td>
                  <td className="px-5 py-2.5"><StatusBadge status={o.replenishment_status} /></td>
                  <td className="px-5 py-2.5"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={9} className="px-5 py-8 text-center text-muted-foreground">No warehouse data.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}