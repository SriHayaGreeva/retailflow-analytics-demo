import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Store, RefreshCw, BarChart3, Users } from "lucide-react";
import { toast } from "sonner";
import {
  KpiStrip, SecondaryStrip, SalesPerformanceChart, AttainmentGauge,
  PerformanceRadar, StockHealthDonut, ForecastAccuracyChart, CategoryMixChart, StoreComparison
} from "@/components/store-analytics/StoreCharts";
import AlertsPanel from "@/components/store-analytics/AlertsPanel";
import ScorecardsTab from "@/components/store-analytics/ScorecardsTab";
import { useDataScope } from "@/hooks/useDataScope";

const PERIODS = ["2026-05", "2026-06", "2026-07"];

/* ---------------- Store dashboard ---------------- */
function StoreDashboard({ storeCode, period, scorecards, inventory, plans, scorecardsAll, onPickStore }) {
  const storeSc = useMemo(() => scorecards.filter((s) => s.store_code === storeCode).sort((a, b) => a.period.localeCompare(b.period)), [scorecards, storeCode]);
  const latest = useMemo(() => storeSc.filter((s) => s.period === period)[0] || storeSc[storeSc.length - 1] || null, [storeSc, period]);
  const prev = useMemo(() => {
    const idx = storeSc.findIndex((s) => s.period === period);
    return idx > 0 ? storeSc[idx - 1] : null;
  }, [storeSc, period]);

  const trend = useMemo(() => storeSc.map((s, i) => ({
    period: s.period, sales: s.sales_amount, target: s.sales_target,
    prior: i > 0 ? storeSc[i - 1].sales_amount : null,
  })), [storeSc]);

  const sparkData = useMemo(() => storeSc.map((s) => ({
    period: s.period, sales: s.sales_amount, txn: s.transaction_count, basket: s.avg_basket_size,
    conv: s.conversion_rate, foot: s.footfall, nps: s.nps_score,
  })), [storeSc]);

  const storeInv = useMemo(() => inventory.filter((i) => i.store_code === storeCode), [inventory, storeCode]);
  const storePlans = useMemo(() => plans.filter((p) => p.store_code === storeCode && p.plan_period === period), [plans, storeCode, period]);

  const forecastAcc = useMemo(() => {
    const withActual = storePlans.filter((p) => p.actual_sales > 0);
    if (!withActual.length) return 0;
    const totalF = withActual.reduce((s, p) => s + p.sales_forecast, 0);
    const totalA = withActual.reduce((s, p) => s + p.actual_sales, 0);
    return totalF ? Math.round((Math.min(totalA, totalF) / totalF) * 100) : 0;
  }, [storePlans]);

  if (!latest) {
    return <div className="sac-tile bg-card rounded-lg p-12 text-center text-muted-foreground">No scorecard data for this store/period.</div>;
  }

  const salesPct = latest.sales_target ? Math.round((latest.sales_amount / latest.sales_target) * 100) : 0;

  return (
    <div className="space-y-6">
      <KpiStrip latest={latest} prev={prev} sparkData={sparkData} />
      <SecondaryStrip latest={latest} storeInv={storeInv} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SalesPerformanceChart trend={trend} />
        <AttainmentGauge pct={salesPct} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PerformanceRadar latest={latest} storeInv={storeInv} forecastAcc={forecastAcc} />
        <StockHealthDonut storeInv={storeInv} />
        <AlertsPanel latest={latest} storeInv={storeInv} storePlans={storePlans} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ForecastAccuracyChart storePlans={storePlans} />
        <CategoryMixChart storeInv={storeInv} />
      </div>

      <StoreComparison scorecards={scorecardsAll} period={period} currentCode={storeCode} onSelect={onPickStore} />
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function StoreAnalytics() {
  const [scorecards, setScorecards] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storeCode, setStoreCode] = useState("");
  const [period, setPeriod] = useState("2026-07");
  const { scope, isScoped, label } = useDataScope();

  const load = async () => {
    setLoading(true);
    try {
      const [sc, inv, pl] = await Promise.all([
        scope ? base44.entities.StoreScorecard.filter(scope, "-updated_date", 300) : base44.entities.StoreScorecard.list("-updated_date", 300),
        scope ? base44.entities.StoreInventory.filter(scope, "-updated_date", 300) : base44.entities.StoreInventory.list("-updated_date", 300),
        scope ? base44.entities.SalesOpPlan.filter(scope, "-updated_date", 300) : base44.entities.SalesOpPlan.list("-updated_date", 300),
      ]);
      setScorecards(sc);
      setInventory(inv);
      setPlans(pl);
    } catch { toast.error("Could not load store analytics"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [JSON.stringify(scope)]);

  const stores = useMemo(() => {
    const map = {};
    scorecards.forEach((s) => { if (!map[s.store_code]) map[s.store_code] = { code: s.store_code, name: s.store_name }; });
    inventory.forEach((i) => { if (!map[i.store_code]) map[i.store_code] = { code: i.store_code, name: i.store_name }; });
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }, [scorecards, inventory]);

  useEffect(() => {
    if (!storeCode && stores.length) setStoreCode(stores[0].code);
  }, [stores, storeCode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <Store className="h-6 w-6 text-chart-1" /> Store-Level Analytics
          </h1>
          <p className="text-sm text-muted-foreground">
            Best-practice retail BI — KPIs, trends, stock health, forecast accuracy, alerts & store ranking.
            {isScoped && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Scope: {label}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={storeCode} onValueChange={setStoreCode}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Select store" /></SelectTrigger>
            <SelectContent>
              {stores.map((s) => <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{PERIODS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
        </div>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList>
          <TabsTrigger value="dashboard"><BarChart3 className="h-4 w-4 mr-1.5" /> Store Dashboard</TabsTrigger>
          <TabsTrigger value="scorecards"><Users className="h-4 w-4 mr-1.5" /> Scorecards</TabsTrigger>
        </TabsList>
        <TabsContent value="dashboard" className="mt-6">
          {storeCode ? <StoreDashboard storeCode={storeCode} period={period} scorecards={scorecards} inventory={inventory} plans={plans} scorecardsAll={scorecards} onPickStore={setStoreCode} /> : <p className="py-12 text-center text-muted-foreground">Select a store to view analytics.</p>}
        </TabsContent>
        <TabsContent value="scorecards" className="mt-6"><ScorecardsTab scorecards={scorecards} loading={loading} onReload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}