import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useDataScope } from "@/hooks/useDataScope";
import { DATA_SOURCES } from "@/components/report-builder/entityMeta";
import ReportResultsTable from "@/components/report-builder/ReportResultsTable";
import { SectionCard } from "@/components/SacKpi";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Play, CheckCheck, Square } from "lucide-react";
import { toast } from "sonner";

export default function ReportBuilder() {
  const [entityKey, setEntityKey] = useState("StoreInventory");
  const [filters, setFilters] = useState({});
  const [selectedColumns, setSelectedColumns] = useState([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const { scope, isScoped, label } = useDataScope();

  const meta = DATA_SOURCES[entityKey];

  useEffect(() => {
    setFilters({});
    setSelectedColumns(meta?.defaultColumns || []);
    setResults(null);
  }, [entityKey]);

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value === "all" ? "" : value }));
  };

  const toggleColumn = (key) => {
    setSelectedColumns((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectAllColumns = () => setSelectedColumns(meta.columns.map((c) => c.key));
  const clearColumns = () => setSelectedColumns([]);

  const activeColumns = useMemo(
    () => meta.columns.filter((c) => selectedColumns.includes(c.key)),
    [meta, selectedColumns]
  );

  const generate = async () => {
    if (activeColumns.length === 0) {
      toast.error("Select at least one column to display");
      return;
    }
    setLoading(true);
    try {
      let query = {};
      for (const f of meta.filters) {
        const val = filters[f.key];
        if (val && String(val).trim()) query[f.key] = String(val).trim();
      }
      if (scope) query = { ...query, ...scope };
      const data =
        Object.keys(query).length > 0
          ? await base44.entities[entityKey].filter(query, "-updated_date", 500)
          : await base44.entities[entityKey].list("-updated_date", 500);
      setResults(data || []);
      toast.success(`Report generated: ${data?.length || 0} records`);
    } catch {
      toast.error("Failed to generate report");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Query & Report Builder</h1>
        <p className="text-sm text-muted-foreground">
          Build custom queries across any data source, apply filters, select columns, and export results.
          {isScoped && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              Scope: {label}
            </span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Config Panel */}
        <div className="lg:col-span-1 space-y-4">
          <SectionCard title="1 · Data Source" subtitle="Select the data source to query">
            <Select value={entityKey} onValueChange={setEntityKey}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(DATA_SOURCES).map(([key, src]) => (
                  <SelectItem key={key} value={key}>
                    {src.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SectionCard>

          {meta.filters.length > 0 && (
            <SectionCard title="2 · Filters" subtitle="Narrow down the data">
              <div className="space-y-3">
                {meta.filters.map((f) => (
                  <div key={f.key}>
                    <Label className="text-xs">{f.label}</Label>
                    {f.type === "enum" ? (
                      <Select
                        value={filters[f.key] || "all"}
                        onValueChange={(v) => setFilter(f.key, v)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          {f.options.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        className="mt-1"
                        placeholder={f.label}
                        value={filters[f.key] || ""}
                        onChange={(e) => setFilter(f.key, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <SectionCard
            title="3 · Columns"
            subtitle="Choose which columns to include"
            action={
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={selectAllColumns} className="h-7 px-2 text-xs">
                  <CheckCheck className="h-3 w-3" /> All
                </Button>
                <Button size="sm" variant="ghost" onClick={clearColumns} className="h-7 px-2 text-xs">
                  <Square className="h-3 w-3" /> None
                </Button>
              </div>
            }
          >
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {meta.columns.map((col) => (
                <label
                  key={col.key}
                  className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/40 rounded px-1 py-0.5"
                >
                  <input
                    type="checkbox"
                    checked={selectedColumns.includes(col.key)}
                    onChange={() => toggleColumn(col.key)}
                    className="rounded border-input"
                  />
                  <span className="text-foreground">{col.label}</span>
                </label>
              ))}
            </div>
          </SectionCard>

          <Button
            onClick={generate}
            disabled={loading || activeColumns.length === 0}
            className="w-full"
          >
            <Play className="h-4 w-4" /> Generate Report
          </Button>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2">
          <SectionCard title="Report Results" subtitle={meta.label}>
            <ReportResultsTable
              columns={activeColumns}
              results={results || []}
              loading={loading}
              entityLabel={meta.label}
            />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}