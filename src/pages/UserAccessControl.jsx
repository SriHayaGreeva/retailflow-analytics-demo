import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { isSuperAdmin, canManagePlatform, ROLES } from "@/lib/auth";
import KpiTile, { SectionCard, StatusBadge } from "@/components/SacKpi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldCheck, UserCog, Plus, RefreshCw, Mail, Lock, Crown, Settings2 } from "lucide-react";
import { toast } from "sonner";
import UserEditDialog from "@/components/user-access/UserEditDialog";

const REGIONS = ["North", "South", "East", "West", "Central"];
const WAREHOUSES = [
  { code: "WH-NORTH", name: "North DC" },
  { code: "WH-SOUTH", name: "South DC" },
  { code: "WH-EAST", name: "East DC" },
  { code: "WH-WEST", name: "West DC" },
];

export default function UserAccessControl() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("store_manager");
  const [inviteRegion, setInviteRegion] = useState("");
  const [inviteStore, setInviteStore] = useState("");
  const [inviteWarehouse, setInviteWarehouse] = useState("");
  const [inviting, setInviting] = useState(false);
  const [search, setSearch] = useState("");
  const [editUser, setEditUser] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await base44.entities.User.list();
      setUsers(data);
    } catch { toast.error("Could not load users"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const invite = async (e) => {
    e.preventDefault();
    setInviting(true);
    try {
      const baseRole = (inviteRole === "super_admin" || inviteRole === "admin") ? "admin" : "user";
      await base44.users.inviteUser(inviteEmail.trim(), baseRole);

      // Update with actual role + assignments
      const refreshed = await base44.entities.User.list();
      const newUser = refreshed.find((u) => u.email === inviteEmail.trim());
      if (newUser) {
        const updates = {};
        if (inviteRole !== baseRole) updates.role = inviteRole;
        if (inviteRole === "regional_manager" && inviteRegion) updates.assigned_region = inviteRegion;
        if (inviteRole === "store_manager" && inviteStore) updates.assigned_store_id = inviteStore;
        if (inviteRole === "warehouse_manager" && inviteWarehouse) updates.assigned_warehouse_id = inviteWarehouse;
        if (Object.keys(updates).length > 0) {
          await base44.entities.User.update(newUser.id, updates);
        }
      }

      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail(""); setInviteRole("store_manager");
      setInviteRegion(""); setInviteStore(""); setInviteWarehouse("");
      load();
    } catch (err) {
      toast.error(err?.message || "Invitation failed");
    } finally {
      setInviting(false);
    }
  };

  const toggleStatus = async (u) => {
    const next = u.status === "active" ? "suspended" : "active";
    try {
      await base44.entities.User.update(u.id, { status: next });
      toast.success(`User ${next}`);
      load();
    } catch { toast.error("Status update failed"); }
  };

  const openEdit = (u) => {
    setEditUser(u);
    setEditOpen(true);
  };

  const filtered = users.filter((u) =>
    (u.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(search.toLowerCase())
  );

  const counts = {
    superAdmin: users.filter((u) => u.role === "super_admin").length,
    admin: users.filter((u) => u.role === "admin").length,
    executive: users.filter((u) => u.role === "executive").length,
    regional: users.filter((u) => u.role === "regional_manager").length,
    store: users.filter((u) => u.role === "store_manager").length,
    warehouse: users.filter((u) => u.role === "warehouse_manager").length,
    active: users.filter((u) => u.status !== "suspended").length,
    total: users.length,
  };

  const editable = isSuperAdmin(currentUser);

  if (!canManagePlatform(currentUser)) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-3">
        <Lock className="h-6 w-6 text-amber-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-amber-900">Access restricted</p>
          <p className="text-sm text-amber-700 mt-1">Platform & Access Control is available to Admins and Super Admins only. Contact your platform administrator if you need elevated access.</p>
        </div>
      </div>
    );
  }

  const getAssignmentLabel = (u) => {
    if (u.role === "regional_manager") return u.assigned_region || "—";
    if (u.role === "store_manager") return u.assigned_store_id || "—";
    if (u.role === "warehouse_manager") return u.assigned_warehouse_id || "—";
    return "All";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" /> Platform & Access Control
          </h1>
          <p className="text-sm text-muted-foreground">
            {isSuperAdmin(currentUser)
              ? "Super Admin — manage roles, assignments, invitations and platform access."
              : "Admin — manage users and access. Super Admin powers are restricted."}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4 mr-1.5" /> Refresh</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Total Users" value={counts.total} icon={UserCog} accent="primary" />
        <KpiTile label="Executives" value={counts.executive + counts.superAdmin + counts.admin} icon={Crown} accent="purple" />
        <KpiTile label="Regional Managers" value={counts.regional} icon={ShieldCheck} accent="green" />
        <KpiTile label="Store / Warehouse Mgrs" value={counts.store + counts.warehouse} icon={UserCog} accent="orange" />
      </div>

      {isSuperAdmin(currentUser) && (
        <SectionCard title="Invite User" subtitle="Send an invitation — assign role and data scope">
          <form onSubmit={invite} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input type="email" placeholder="Email address" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ROLES).map(([key, r]) => (
                    <SelectItem key={key} value={key} disabled={key === "super_admin" && !isSuperAdmin(currentUser)}>
                      {key === "super_admin" && <Crown className="h-3.5 w-3.5 mr-1.5 inline" />}{r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {inviteRole === "regional_manager" && (
              <Select value={inviteRegion} onValueChange={setInviteRegion}>
                <SelectTrigger><SelectValue placeholder="Assign region" /></SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {inviteRole === "store_manager" && (
              <Input placeholder="Store code (e.g. ST-001)" value={inviteStore} onChange={(e) => setInviteStore(e.target.value)} />
            )}
            {inviteRole === "warehouse_manager" && (
              <Select value={inviteWarehouse} onValueChange={setInviteWarehouse}>
                <SelectTrigger><SelectValue placeholder="Assign warehouse" /></SelectTrigger>
                <SelectContent>
                  {WAREHOUSES.map((w) => <SelectItem key={w.code} value={w.code}>{w.name} ({w.code})</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Button type="submit" disabled={inviting}>
              <Plus className="h-4 w-4 mr-1.5" /> {inviting ? "Sending…" : "Send Invite"}
            </Button>
          </form>
        </SectionCard>
      )}

      <SectionCard title="User Directory" subtitle={`${filtered.length} users`}
        action={<Input placeholder="Search name or email…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />}
      >
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-2 font-medium">User</th>
                <th className="px-5 py-2 font-medium">Role</th>
                <th className="px-5 py-2 font-medium">Data Scope</th>
                <th className="px-5 py-2 font-medium">Status</th>
                <th className="px-5 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white" style={{ background: ROLES[u.role]?.color || "#6A6D70" }}>
                        {(u.full_name || u.email || "U").charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium">{u.full_name || "—"}</span>
                          {u.role === "super_admin" && <Crown className="h-3.5 w-3.5 text-chart-4" />}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Mail className="h-3 w-3" />{u.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium" style={{ background: `${ROLES[u.role]?.color || "#6A6D70"}15`, color: ROLES[u.role]?.color || "#6A6D70" }}>
                      {ROLES[u.role]?.label || u.role}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-xs">{getAssignmentLabel(u)}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={u.status || "active"} /></td>
                  <td className="px-5 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {editable && u.id !== currentUser?.id && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                            <Settings2 className="h-3.5 w-3.5 mr-1" /> Edit
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => toggleStatus(u)}>
                            {u.status === "suspended" ? "Activate" : "Suspend"}
                          </Button>
                        </>
                      )}
                      {u.id === currentUser?.id && <span className="text-xs text-muted-foreground">You</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <UserEditDialog user={editUser} open={editOpen} onOpenChange={setEditOpen} onSaved={load} />
    </div>
  );
}