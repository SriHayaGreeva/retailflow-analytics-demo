import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Cloud, Loader2, Download, CheckCircle2, AlertCircle } from "lucide-react";

export default function SapExtractionPanel({ onExtracted }) {
  const [dateFrom, setDateFrom] = useState("2026-04-01");
  const [dateTo, setDateTo] = useState("2026-04-30");
  const [plantsText, setPlantsText] = useState("2901, 2902");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleExtract = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const plants = plantsText.split(",").map((p) => p.trim()).filter(Boolean);
      const response = await base44.functions.invoke("sapExtractData", {
        dateFrom: `${dateFrom}T00:00:00`,
        dateTo: `${dateTo}T23:59:59`,
        plants,
        clearExisting: true,
      });
      setResult(response.data);
      if (onExtracted) onExtracted();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "Extraction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border bg-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Cloud className="h-5 w-5 text-chart-1" />
        <h3 className="font-semibold text-foreground">SAP S/4HANA Cloud — Data Extraction</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        Extracts Sales Orders and Purchase Orders from SAP S/4HANA Cloud via OData API, filtered by date range and plant.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Date From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Date To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Plants (comma-separated)</label>
          <input
            type="text"
            value={plantsText}
            onChange={(e) => setPlantsText(e.target.value)}
            placeholder="2901, 2902"
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={handleExtract} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {loading ? "Extracting…" : "Extract Data"}
        </Button>
        {loading && <span className="text-sm text-muted-foreground">Connecting to SAP S/4HANA Cloud…</span>}
      </div>

      {result && (
        <div className="rounded-md border border-chart-2/30 bg-chart-2/5 p-4 space-y-2">
          <div className="flex items-center gap-2 text-chart-2 font-medium text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Extraction Complete
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Sales Orders Fetched</p>
              <p className="font-semibold sac-kpi-num">{result.salesOrdersFetched}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sales Line Items Stored</p>
              <p className="font-semibold sac-kpi-num">{result.salesRecordsStored}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Purchase Orders Fetched</p>
              <p className="font-semibold sac-kpi-num">{result.purchaseOrdersFetched}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Purchase Line Items Stored</p>
              <p className="font-semibold sac-kpi-num">{result.purchaseRecordsStored}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Period: {result.dateRange?.from?.split("T")[0]} → {result.dateRange?.to?.split("T")[0]} · Plants: {result.plants?.join(", ")}
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 space-y-1">
          <div className="flex items-center gap-2 text-destructive font-medium text-sm">
            <AlertCircle className="h-4 w-4" />
            Extraction Failed
          </div>
          <p className="text-sm text-destructive/90 break-words">{error}</p>
        </div>
      )}
    </div>
  );
}