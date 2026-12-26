import React, { useState, useMemo } from "react";
import { Search, Download, Loader2, FileX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function formatValue(value, type) {
  if (value === null || value === undefined || value === "") return "—";
  switch (type) {
    case "currency":
      return Number(value).toLocaleString("en-US", { maximumFractionDigits: 0 });
    case "percent":
      return `${Number(value).toFixed(1)}%`;
    case "number":
      return Number(value).toLocaleString("en-US");
    case "date":
      return String(value).split("T")[0];
    case "enum":
      return String(value).replace(/_/g, " ");
    default:
      return String(value);
  }
}

function exportCSV(columns, results, entityLabel) {
  const headers = columns.map((c) => `"${c.label}"`).join(",");
  const rows = results
    .map((r) =>
      columns
        .map((c) => {
          const val = r[c.key];
          const str = val !== null && val !== undefined ? String(val) : "";
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    )
    .join("\n");
  const csv = headers + "\n" + rows;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${entityLabel.replace(/\s+/g, "_")}_report_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportResultsTable({ columns, results, loading, entityLabel }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return results;
    const q = search.toLowerCase();
    return results.filter((r) =>
      columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q))
    );
  }, [results, search, columns]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-2 text-sm text-muted-foreground">Generating report…</span>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <FileX className="h-10 w-10 text-muted-foreground/40" />
        <p className="mt-2 text-sm text-muted-foreground">
          No data to display. Configure your query and click Generate Report.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter results…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 max-w-xs"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {filtered.length} of {results.length} records
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportCSV(columns, filtered, entityLabel)}
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap"
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((row, i) => (
              <tr key={row.id || i} className="hover:bg-muted/30">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`px-3 py-2 whitespace-nowrap text-foreground ${
                      c.type === "currency" || c.type === "number" || c.type === "percent"
                        ? "tabular-nums text-right"
                        : ""
                    }`}
                  >
                    {c.key === "summary" || c.key === "comments" ? (
                      <span className="block max-w-xs truncate" title={String(row[c.key] ?? "")}>
                        {formatValue(row[c.key], c.type)}
                      </span>
                    ) : (
                      formatValue(row[c.key], c.type)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}