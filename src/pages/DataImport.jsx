import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import KpiTile, { SectionCard } from "@/components/SacKpi";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileSpreadsheet, Download, CheckCircle2, XCircle, Loader2, Database } from "lucide-react";
import { toast } from "sonner";

/* ---------------- helpers ---------------- */
function downloadTemplate(filename, headers) {
  const csv = headers.join(",") + "\n";
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const INVENTORY_HEADERS = [
  "store_code", "store_name", "region", "material_code", "material_name",
  "material_category", "uom", "stock_quantity", "reorder_point", "max_stock",
  "unit_cost", "stock_value", "stock_status", "owner",
];
const BUDGET_HEADERS = [
  "fund_center", "fund_center_name", "commitment_item", "fiscal_year", "fiscal_period",
  "budget_type", "budget_amount", "currency", "consumed_amount", "available_amount",
  "status", "availability_control", "owner",
];

/* ---------------- Importer component ---------------- */
function Importer({ entityName, label, headers, schema, templateName }) {
  const [file, setFile] = useState(null);
  const [stage, setStage] = useState("idle"); // idle | extracting | preview | importing | done
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [result, setResult] = useState(null);

  const reset = () => {
    setFile(null);
    setStage("idle");
    setRecords([]);
    setErrors([]);
    setResult(null);
  };

  const extract = async () => {
    if (!file) return;
    setStage("extracting");
    setResult(null);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const out = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: schema,
      });
      if (out.status === "error") {
        setErrors([out.details || "Extraction failed"]);
        setStage("idle");
        return;
      }
      const rows = Array.isArray(out.output) ? out.output : (out.output ? [out.output] : []);
      if (!rows.length) {
        setErrors(["No rows detected in the file."]);
        setStage("idle");
        return;
      }
      setRecords(rows);
      setErrors([]);
      setStage("preview");
    } catch (e) {
      setErrors([e?.message || "Could not read the file."]);
      setStage("idle");
    }
  };

  const importRows = async () => {
    setStage("importing");
    try {
      const created = await base44.entities[entityName].bulkCreate(records);
      const count = Array.isArray(created) ? created.length : (created?.length || 0);
      setResult({ success: count, failed: 0, total: records.length });
      setStage("done");
      toast.success(`${count} ${label} records imported`);
    } catch (e) {
      setResult({ success: 0, failed: records.length, total: records.length, error: e?.message });
      setStage("done");
      toast.error("Import failed");
    }
  };

  return (
    <div className="space-y-6">
      <SectionCard title={`Import ${label}`} subtitle="Upload a CSV or Excel file — data is previewed before it is saved.">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-md border border-input bg-transparent px-4 py-2 text-sm font-medium cursor-pointer hover:bg-accent/10">
            <FileSpreadsheet className="h-4 w-4" />
            {file ? file.name : "Choose file"}
            <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] || null); setStage("idle"); setResult(null); }} />
          </label>
          <Button variant="outline" size="sm" onClick={() => downloadTemplate(templateName, headers)}>
            <Download className="h-4 w-4 mr-1.5" /> Download template
          </Button>
          <Button size="sm" disabled={!file || stage === "extracting" || stage === "importing"} onClick={extract}>
            {stage === "extracting" ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Reading…</> : <><UploadCloud className="h-4 w-4 mr-1.5" /> Read file</>}
          </Button>
          {(stage === "preview" || stage === "done") && <Button variant="ghost" size="sm" onClick={reset}>Reset</Button>}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Supported: CSV, XLSX. Column headers should match the template. Numbers must be numeric; enums must match allowed values.</p>
      </SectionCard>

      {errors.length > 0 && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-1">
          {errors.map((e, i) => <p key={i} className="text-sm text-destructive flex items-center gap-2"><XCircle className="h-4 w-4" /> {e}</p>)}
        </div>
      )}

      {stage === "preview" && (
        <SectionCard title="Preview" subtitle={`${records.length} records detected — review then confirm import`}>
          <div className="overflow-x-auto -mx-5 max-h-[420px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-left uppercase text-muted-foreground">
                  {Object.keys(records[0] || {}).map((k) => <th key={k} className="px-3 py-2 font-medium whitespace-nowrap">{k}</th>)}
                </tr>
              </thead>
              <tbody>
                {records.slice(0, 50).map((r, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/40">
                    {Object.keys(records[0] || {}).map((k) => <td key={k} className="px-3 py-1.5 whitespace-nowrap">{String(r[k] ?? "")}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            {records.length > 50 && <p className="px-3 py-2 text-xs text-muted-foreground">Showing first 50 of {records.length} rows.</p>}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={reset}>Cancel</Button>
            <Button size="sm" onClick={importRows}><Database className="h-4 w-4 mr-1.5" /> Import {records.length} records</Button>
          </div>
        </SectionCard>
      )}

      {stage === "done" && result && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiTile label="Total Rows" value={result.total} icon={FileSpreadsheet} accent="primary" />
          <KpiTile label="Imported" value={result.success} icon={CheckCircle2} accent="green" />
          <KpiTile label="Failed" value={result.failed} icon={XCircle} accent="red" />
          {result.error && <div className="sm:col-span-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{result.error}</div>}
          <div className="sm:col-span-3 flex justify-end">
            <Button variant="outline" size="sm" onClick={reset}>Import another file</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Page shell ---------------- */
export default function DataImport() {
  const [invSchema, setInvSchema] = useState(null);
  const [budSchema, setBudSchema] = useState(null);

  React.useEffect(() => {
    (async () => {
      try {
        const [i, b] = await Promise.all([
          base44.entities.StoreInventory.schema(),
          base44.entities.Budget.schema(),
        ]);
        setInvSchema(i);
        setBudSchema(b);
      } catch { /* schemas optional */ }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
          <UploadCloud className="h-6 w-6 text-chart-1" /> Bulk Data Import
        </h1>
        <p className="text-sm text-muted-foreground">Upload spreadsheet files to bulk-update inventory and budgets. Download a template, fill it, and import.</p>
      </div>

      <Tabs defaultValue="inventory">
        <TabsList>
          <TabsTrigger value="inventory"><FileSpreadsheet className="h-4 w-4 mr-1.5" /> Store Inventory</TabsTrigger>
          <TabsTrigger value="budget"><Database className="h-4 w-4 mr-1.5" /> Budget</TabsTrigger>
        </TabsList>
        <TabsContent value="inventory" className="mt-6">
          <Importer entityName="StoreInventory" label="Inventory" headers={INVENTORY_HEADERS} schema={invSchema || {}} templateName="inventory_template.csv" />
        </TabsContent>
        <TabsContent value="budget" className="mt-6">
          <Importer entityName="Budget" label="Budget" headers={BUDGET_HEADERS} schema={budSchema || {}} templateName="budget_template.csv" />
        </TabsContent>
      </Tabs>
    </div>
  );
}