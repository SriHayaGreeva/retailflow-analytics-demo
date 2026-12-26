import React, { useMemo } from "react";
import KpiTile, { SectionCard } from "@/components/SacKpi";
import { Package, ShoppingBag, DollarSign, Factory } from "lucide-react";

const fmt = (v) => "AED " + (v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "K" : Math.round(v || 0).toLocaleString());

export default function SapPurchaseTab({ records }) {
  const kpis = useMemo(() => {
    const total = records.length;
    const totalAmount = records.reduce((s, r) => s + (r.net_amount || 0), 0);
    const totalQty = records.reduce((s, r) => s + (r.order_quantity || 0), 0);
    const uniqueOrders = new Set(records.map((r) => r.purchase_order)).size;
    return { total, totalAmount, totalQty, uniqueOrders };
  }, [records]);

  const byPlant = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      const p = r.plant || "Unknown";
      if (!map[p]) map[p] = { plant: p, count: 0, amount: 0 };
      map[p].count++;
      map[p].amount += r.net_amount || 0;
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount);
  }, [records]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Purchase Line Items" value={kpis.total} icon={Package} accent="primary" />
        <KpiTile label="Unique Purchase Orders" value={kpis.uniqueOrders} icon={ShoppingBag} accent="blue" />
        <KpiTile label="Total Net Amount" value={fmt(kpis.totalAmount)} icon={DollarSign} accent="green" />
        <KpiTile label="Total Quantity" value={kpis.totalQty.toLocaleString()} icon={Factory} accent="orange" />
      </div>

      {byPlant.length > 0 && (
        <SectionCard title="Summary by Plant" subtitle="Purchase line items and net amount per plant">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {byPlant.map((p) => (
              <div key={p.plant} className="rounded-md border p-4">
                <p className="text-xs text-muted-foreground">Plant {p.plant}</p>
                <p className="text-xl font-semibold sac-kpi-num mt-1">{fmt(p.amount)}</p>
                <p className="text-xs text-muted-foreground mt-1">{p.count} line items</p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard title="Purchase Order Line Items" subtitle={`${records.length} records from SAP S/4HANA`}>
        <div className="overflow-x-auto -mx-5 max-h-[560px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card z-10">
              <tr className="border-b text-left uppercase text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Purchase Order</th>
                <th className="px-5 py-2 font-medium">Item</th>
                <th className="px-5 py-2 font-medium">Plant</th>
                <th className="px-5 py-2 font-medium">Material</th>
                <th className="px-5 py-2 font-medium">Description</th>
                <th className="px-5 py-2 font-medium text-right">Qty</th>
                <th className="px-5 py-2 font-medium text-right">Net Amount</th>
                <th className="px-5 py-2 font-medium">Date</th>
                <th className="px-5 py-2 font-medium">Supplier</th>
                <th className="px-5 py-2 font-medium">PO Type</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={r.id || i} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5 font-medium text-foreground">{r.purchase_order}</td>
                  <td className="px-5 py-2.5 text-xs">{r.purchase_order_item}</td>
                  <td className="px-5 py-2.5 text-xs font-medium">{r.plant}</td>
                  <td className="px-5 py-2.5 text-xs">{r.material}</td>
                  <td className="px-5 py-2.5 text-xs">{r.material_description || "—"}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num">{(r.order_quantity || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-right sac-kpi-num font-medium">{fmt(r.net_amount)}</td>
                  <td className="px-5 py-2.5 text-xs">{r.purchase_order_date || "—"}</td>
                  <td className="px-5 py-2.5 text-xs">{r.supplier || "—"}</td>
                  <td className="px-5 py-2.5 text-xs">{r.purchase_order_type || "—"}</td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={10} className="px-5 py-8 text-center text-muted-foreground">No purchase data extracted yet. Run the extraction above.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}