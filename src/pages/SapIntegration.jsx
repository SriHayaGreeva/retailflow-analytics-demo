import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Cloud, Loader2 } from "lucide-react";
import SapExtractionPanel from "@/components/sap/SapExtractionPanel";
import SapSalesTab from "@/components/sap/SapSalesTab";
import SapPurchaseTab from "@/components/sap/SapPurchaseTab";

export default function SapIntegration() {
  const [salesRecords, setSalesRecords] = useState([]);
  const [purchaseRecords, setPurchaseRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sales, purchase] = await Promise.all([
        base44.entities.SapSalesOrder.list("-updated_date", 500),
        base44.entities.SapPurchaseOrder.list("-updated_date", 500),
      ]);
      setSalesRecords(sales || []);
      setPurchaseRecords(purchase || []);
    } catch {
      setSalesRecords([]);
      setPurchaseRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Cloud className="h-7 w-7 text-chart-1" />
        <div>
          <h1 className="text-2xl font-semibold text-foreground">SAP S/4HANA Integration</h1>
          <p className="text-sm text-muted-foreground">Connect to SAP S/4HANA Cloud and extract Sales & Purchase data via OData API.</p>
        </div>
      </div>

      <SapExtractionPanel onExtracted={fetchData} />

      {loading ? (
        <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <Tabs defaultValue="sales">
          <TabsList>
            <TabsTrigger value="sales">Sales Orders ({salesRecords.length})</TabsTrigger>
            <TabsTrigger value="purchase">Purchase Orders ({purchaseRecords.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="sales"><SapSalesTab records={salesRecords} /></TabsContent>
          <TabsContent value="purchase"><SapPurchaseTab records={purchaseRecords} /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}