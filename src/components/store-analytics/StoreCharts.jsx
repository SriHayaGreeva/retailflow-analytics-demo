import React, { useMemo } from "react";
import KpiTile from "./KpiTile";
import { SectionCard } from "@/components/SacKpi";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  RadialBarChart, RadialBar, PieChart, Pie, Cell, BarChart
} from "recharts";
import { TrendingUp, Receipt, ShoppingCart, Activity, Footprints, ThumbsUp, PackageX, Gauge, DollarSign } from "lucide-react";

const fmt$ = (n) => `AED ${(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const fmtK = (n) => `AED ${((n || 0) / 1000).toFixed(1)}K`;

/* ---------------- KPI strip ---------------- */
export function KpiStrip({ latest, prev, sparkData }) {
  const salesTrend = prev ? Math.round(((latest.sales_amount - prev.sales_amount) / prev.sales_amount) * 100) : null;
  const basketTrend = prev ? Math.round(((latest.avg_basket_size - prev.avg_basket_size) / (prev.avg_basket_size || 1)) * 100) : null;
  const convTrend = prev ? +(((latest.conversion_rate - prev.conversion_rate))).toFixed(1) : null;
  const npsTrend = prev ? (latest.nps_score - prev.nps_score) : null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      <KpiTile label="Sales (MTD)" value={fmtK(latest.sales_amount)} sub={`${Math.round((latest.sales_amount / (latest.sales_target || 1)) * 100)}% of target`} trend={salesTrend !== null ? `${salesTrend}%` : undefined} trendDir={salesTrend >= 0 ? "up" : "down"} icon={DollarSign} accent="primary" spark={sparkData.map((p) => ({ v: p.sales }))} />
      <KpiTile label="Transactions" value={(latest.transaction_count || 0).toLocaleString()} icon={Receipt} accent="green" spark={sparkData.map((p) => ({ v: p.txn }))} />
      <KpiTile label="Avg Basket" value={`$${(latest.avg_basket_size || 0).toFixed(2)}`} trend={basketTrend !== null ? `${basketTrend}%` : undefined} trendDir={basketTrend >= 0 ? "up" : "down"} icon={ShoppingCart} accent="accent" spark={sparkData.map((p) => ({ v: p.basket }))} />
      <KpiTile label="Conversion" value={`${(latest.conversion_rate || 0).toFixed(1)}%`} trend={convTrend !== null ? `${convTrend}pp` : undefined} trendDir={convTrend >= 0 ? "up" : "down"} icon={Activity} accent="purple" spark={sparkData.map((p) => ({ v: p.conv }))} />
      <KpiTile label="Footfall" value={(latest.footfall || 0).toLocaleString()} icon={Footprints} accent="teal" spark={sparkData.map((p) => ({ v: p.foot }))} />
      <KpiTile label="NPS" value={latest.nps_score || 0} trend={npsTrend !== null ? `${npsTrend > 0 ? "+" : ""}${npsTrend}` : undefined} trendDir={npsTrend >= 0 ? "up" : "down"} icon={ThumbsUp} accent="green" spark={sparkData.map((p) => ({ v: p.nps }))} />
    </div>
  );
}

/* ---------------- Secondary KPI strip ---------------- */
export function SecondaryStrip({ latest, storeInv }) {
  const stockValue = storeInv.reduce((s, i) => s + (i.stock_value || 0), 0);
  const lowStock = storeInv.filter((i) => i.stock_status === "low_stock" || i.stock_status === "out_of_stock").length;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <KpiTile label="Labor Cost" value={fmtK(latest.labor_cost)} sub={`${Math.round((latest.labor_cost / (latest.sales_amount || 1)) * 100)}% of sales`} icon={Receipt} accent="accent" />
      <KpiTile label="Shrinkage" value={`${(latest.shrinkage_pct || 0).toFixed(2)}%`} icon={PackageX} accent="red" />
      <KpiTile label="Inventory Turns" value={(latest.inventory_turns || 0).toFixed(1)} icon={Gauge} accent="primary" />
      <KpiTile label="Stock Value" value={fmtK(stockValue)} sub={`${lowStock} low/outs`} icon={TrendingUp} accent="teal" />
    </div>
  );
}

/* ---------------- Sales performance (bars + target line + prior period) ---------------- */
export function SalesPerformanceChart({ trend }) {
  return (
    <SectionCard title="Sales vs Target" subtitle="Monthly trend with target & prior-period comparison" className="lg:col-span-2">
      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `${v / 1000}K`} />
          <Tooltip formatter={(v) => fmt$(v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="sales" name="Sales" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} barSize={28} />
          <Line type="monotone" dataKey="target" name="Target" stroke="hsl(var(--chart-3))" strokeWidth={2} strokeDasharray="5 5" dot={false} />
          <Line type="monotone" dataKey="prior" name="Prior Period" stroke="hsl(var(--chart-5))" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Target attainment gauge ---------------- */
export function AttainmentGauge({ pct }) {
  const data = [{ name: "attain", value: Math.min(100, pct), fill: pct >= 100 ? "hsl(var(--chart-2))" : pct >= 85 ? "hsl(var(--chart-3))" : "hsl(var(--chart-6))" }];
  return (
    <SectionCard title="Target Attainment" subtitle="Sales vs target %">
      <ResponsiveContainer width="100%" height={300}>
        <RadialBarChart innerRadius="45%" outerRadius="90%" data={data} startAngle={90} endAngle={-270}>
          <RadialBar background dataKey="value" cornerRadius={8} />
          <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground" style={{ fontSize: 30, fontWeight: 700 }}>{pct}%</text>
          <text x="50%" y="60%" textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground" style={{ fontSize: 11 }}>attainment</text>
        </RadialBarChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Performance radar ---------------- */
export function PerformanceRadar({ latest, storeInv, forecastAcc }) {
  const data = [
    { metric: "Sales", value: latest.sales_target ? Math.min(100, Math.round((latest.sales_amount / latest.sales_target) * 100)) : 0 },
    { metric: "Conversion", value: Math.round(latest.conversion_rate || 0) },
    { metric: "NPS", value: Math.max(0, Math.round(((latest.nps_score || 0) + 100) / 2)) },
    { metric: "Turns", value: Math.min(100, Math.round((latest.inventory_turns || 0) * 20)) },
    { metric: "Stock Health", value: storeInv.length ? Math.round((storeInv.filter((i) => i.stock_status === "in_stock").length / storeInv.length) * 100) : 0 },
    { metric: "Forecast", value: forecastAcc || 0 },
  ];
  return (
    <SectionCard title="Performance Radar" subtitle="Multi-metric scorecard (0–100)">
      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={data}>
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
          <Radar dataKey="value" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.35} />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Stock health donut ---------------- */
const STATUS_COLORS = {
  in_stock: "hsl(var(--chart-2))",
  low_stock: "hsl(var(--chart-3))",
  out_of_stock: "hsl(var(--chart-6))",
  overstock: "hsl(var(--chart-4))",
};

export function StockHealthDonut({ storeInv }) {
  const map = { in_stock: 0, low_stock: 0, out_of_stock: 0, overstock: 0 };
  storeInv.forEach((i) => { if (map[i.stock_status] !== undefined) map[i.stock_status]++; });
  const data = Object.entries(map).filter(([, v]) => v > 0).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }));
  const total = storeInv.length || 1;
  return (
    <SectionCard title="Stock Health" subtitle={`${storeInv.length} SKUs tracked`}>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
            {data.map((d) => {
              const key = d.name.replace(/ /g, "_");
              return <Cell key={d.name} fill={STATUS_COLORS[key] || "hsl(var(--chart-1))"} />;
            })}
          </Pie>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 11, textTransform: "capitalize" }} />
        </PieChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Forecast accuracy (forecast vs actual by category) ---------------- */
export function ForecastAccuracyChart({ storePlans }) {
  const byCat = useMemo(() => {
    const map = {};
    storePlans.forEach((p) => {
      if (!map[p.product_category]) map[p.product_category] = { category: p.product_category, forecast: 0, actual: 0 };
      map[p.product_category].forecast += p.sales_forecast || 0;
      map[p.product_category].actual += p.actual_sales || 0;
    });
    return Object.values(map);
  }, [storePlans]);
  if (!byCat.length) return <SectionCard title="Forecast vs Actual" subtitle="By category"><p className="py-12 text-center text-sm text-muted-foreground">No S&OP data for this store.</p></SectionCard>;
  return (
    <SectionCard title="Forecast vs Actual" subtitle="By product category" className="lg:col-span-2">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={byCat}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
          <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="forecast" name="Forecast" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} barSize={18} />
          <Bar dataKey="actual" name="Actual" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Category mix (stock value by category) ---------------- */
const CAT_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))", "hsl(var(--chart-6))"];

export function CategoryMixChart({ storeInv }) {
  const data = useMemo(() => {
    const map = {};
    storeInv.forEach((i) => {
      const c = i.material_category || "Other";
      map[c] = (map[c] || 0) + (i.stock_value || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [storeInv]);
  if (!data.length) return <SectionCard title="Category Mix" subtitle="Stock value by category"><p className="py-12 text-center text-sm text-muted-foreground">No inventory data.</p></SectionCard>;
  return (
    <SectionCard title="Category Mix" subtitle="Stock value by category">
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={95} label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`} labelLine={false} style={{ fontSize: 10 }}>
            {data.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
          </Pie>
          <Tooltip formatter={(v) => fmt$(v)} />
        </PieChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}

/* ---------------- Store comparison ranking ---------------- */
export function StoreComparison({ scorecards, period, currentCode, onSelect }) {
  const data = useMemo(() => {
    const byStore = {};
    scorecards.filter((s) => s.period === period).forEach((s) => {
      if (!byStore[s.store_code]) byStore[s.store_code] = { code: s.store_code, name: s.store_name, sales: 0, target: 0 };
      byStore[s.store_code].sales += s.sales_amount || 0;
      byStore[s.store_code].target += s.sales_target || 0;
    });
    return Object.values(byStore).map((d) => ({ ...d, attain: d.target ? Math.round((d.sales / d.target) * 100) : 0 })).sort((a, b) => b.attain - a.attain);
  }, [scorecards, period]);
  if (!data.length) return null;
  return (
    <SectionCard title="Store Ranking" subtitle={`Target attainment — ${period}`} className="lg:col-span-2">
      <ResponsiveContainer width="100%" height={Math.max(220, data.length * 36)}>
        <BarChart data={data} layout="vertical" margin={{ left: 20, right: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
          <XAxis type="number" domain={[0, 120]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" unit="%" />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={110} />
          <Tooltip />
          <Bar dataKey="attain" name="Attainment" radius={[0, 4, 4, 0]} barSize={20} onClick={(d) => onSelect && onSelect(d.code)}>
            {data.map((d) => <Cell key={d.code} fill={d.code === currentCode ? "hsl(var(--chart-3))" : d.attain >= 100 ? "hsl(var(--chart-2))" : d.attain >= 85 ? "hsl(var(--chart-1))" : "hsl(var(--chart-6))"} className="cursor-pointer" />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </SectionCard>
  );
}