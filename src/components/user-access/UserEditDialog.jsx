import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLES } from "@/lib/auth";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const REGIONS = ["North", "South", "East", "West", "Central"];
const WAREHOUSES = [
  { code: "WH-NORTH", name: "North DC" },
  { code: "WH-SOUTH", name: "South DC" },
  { code: "WH-EAST", name: "East DC" },
  { code: "WH-WEST", name: "West DC" },
];

export default function UserEditDialog({ user, open, onOpenChange, onSaved }) {
  const [role, setRole] = useState(user?.role || "store_manager");
  const [assignedRegion, setAssignedRegion] = useState(user?.assigned_region || "");
  const [assignedStore, setAssignedStore] = useState(user?.assigned_store_id || "");
  const [assignedWarehouse, setAssignedWarehouse] = useState(user?.assigned_warehouse_id || "");
  const [approvalLimit, setApprovalLimit] = useState(user?.approval_limit || 0);
  const [canApprove, setCanApprove] = useState(user?.can_approve_workflows || false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setRole(user.role || "store_manager");
      setAssignedRegion(user.assigned_region || "");
      setAssignedStore(user.assigned_store_id || "");
      setAssignedWarehouse(user.assigned_warehouse_id || "");
      setApprovalLimit(user.approval_limit || 0);
      setCanApprove(user.can_approve_workflows || false);
    }
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = {
        role,
        approval_limit: Number(approvalLimit) || 0,
        can_approve_workflows: canApprove,
      };
      if (role === "regional_manager") updates.assigned_region = assignedRegion;
      if (role === "store_manager") updates.assigned_store_id = assignedStore;
      if (role === "warehouse_manager") updates.assigned_warehouse_id = assignedWarehouse;

      await base44.entities.User.update(user.id, updates);
      toast.success("User updated successfully");
      onOpenChange(false);
      if (onSaved) onSaved();
    } catch (err) {
      toast.error(err?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const needsRegion = role === "regional_manager";
  const needsStore = role === "store_manager";
  const needsWarehouse = role === "warehouse_manager";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User — {user?.full_name || user?.email}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs mb-1.5 block">Role</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(ROLES).map(([key, r]) => (
                  <SelectItem key={key} value={key}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {needsRegion && (
            <div>
              <Label className="text-xs mb-1.5 block">Assigned Region</Label>
              <Select value={assignedRegion} onValueChange={setAssignedRegion}>
                <SelectTrigger><SelectValue placeholder="Select region" /></SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {needsStore && (
            <div>
              <Label className="text-xs mb-1.5 block">Assigned Store Code</Label>
              <Input value={assignedStore} onChange={(e) => setAssignedStore(e.target.value)} placeholder="e.g. ST-001" />
            </div>
          )}

          {needsWarehouse && (
            <div>
              <Label className="text-xs mb-1.5 block">Assigned Warehouse</Label>
              <Select value={assignedWarehouse} onValueChange={setAssignedWarehouse}>
                <SelectTrigger><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                <SelectContent>
                  {WAREHOUSES.map((w) => <SelectItem key={w.code} value={w.code}>{w.name} ({w.code})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label className="text-xs mb-1.5 block">Approval Limit (AED)</Label>
            <Input type="number" value={approvalLimit} onChange={(e) => setApprovalLimit(e.target.value)} placeholder="0" />
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label className="text-sm font-medium">Can Approve Workflows</Label>
              <p className="text-xs text-muted-foreground">Allow this user to approve budget & consolidation workflows</p>
            </div>
            <Switch checked={canApprove} onCheckedChange={setCanApprove} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}