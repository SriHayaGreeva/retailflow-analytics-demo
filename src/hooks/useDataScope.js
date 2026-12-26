import { useAuth } from "@/lib/AuthContext";

/**
 * Returns the data scope filter for the current user based on their role.
 * - super_admin / admin / executive → no filter (all data)
 * - regional_manager → filtered by assigned_region
 * - store_manager → filtered by assigned_store_id (mapped to store_code)
 * - warehouse_manager → filtered by assigned_warehouse_id (mapped to warehouse_code)
 */
export function useDataScope() {
  const { user } = useAuth();

  if (!user) return { scope: null, isScoped: false, role: null, label: "" };

  const role = user.role;

  if (role === "super_admin" || role === "admin" || role === "executive") {
    return { scope: null, isScoped: false, role, label: "All Data" };
  }

  if (role === "regional_manager") {
    return {
      scope: { region: user.assigned_region },
      isScoped: true,
      role,
      label: `Region: ${user.assigned_region || "Unassigned"}`,
      region: user.assigned_region,
    };
  }

  if (role === "store_manager") {
    return {
      scope: { store_code: user.assigned_store_id },
      isScoped: true,
      role,
      label: `Store: ${user.assigned_store_id || "Unassigned"}`,
      storeCode: user.assigned_store_id,
    };
  }

  if (role === "warehouse_manager") {
    return {
      scope: { warehouse_code: user.assigned_warehouse_id },
      isScoped: true,
      role,
      label: `Warehouse: ${user.assigned_warehouse_id || "Unassigned"}`,
      warehouseCode: user.assigned_warehouse_id,
    };
  }

  return { scope: null, isScoped: false, role, label: "All Data" };
}