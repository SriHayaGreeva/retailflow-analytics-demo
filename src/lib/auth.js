import { base44 } from "@/api/base44Client";

export const ROLES = {
  super_admin: { label: "Super Admin", level: 100, color: "#6B3FA0" },
  admin: { label: "Admin", level: 80, color: "#0070F2" },
  executive: { label: "Executive / Leadership", level: 60, color: "#0094EC" },
  regional_manager: { label: "Regional Manager", level: 40, color: "#1B8A5A" },
  store_manager: { label: "Store Manager", level: 20, color: "#E35500" },
  warehouse_manager: { label: "Warehouse Manager", level: 20, color: "#E35500" },
};

export function canManagePlatform(user) {
  return user && (user.role === "super_admin" || user.role === "admin");
}

export function isSuperAdmin(user) {
  return user && user.role === "super_admin";
}

export function canApproveWorkflows(user) {
  if (!user) return false;
  if (user.role === "super_admin" || user.role === "admin") return true;
  return user.can_approve_workflows === true;
}

export async function getCurrentUser() {
  try {
    return await base44.auth.me();
  } catch {
    return null;
  }
}