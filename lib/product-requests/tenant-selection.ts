export type TenantMembershipLike = { tenant_id: unknown };

export type SingleTenantSelectionResult =
  | { ok: true; tenantId: string }
  | { ok: false; reason: "missing" | "multiple" };

export function resolveSingleTenantSelection(
  memberships: readonly TenantMembershipLike[] | null | undefined,
): SingleTenantSelectionResult {
  const tenantIds = new Set<string>();

  for (const membership of memberships ?? []) {
    const tenantId =
      typeof membership.tenant_id === "string" ? membership.tenant_id.trim() : "";
    if (tenantId) tenantIds.add(tenantId);
  }

  if (tenantIds.size === 0) return { ok: false, reason: "missing" };
  if (tenantIds.size > 1) return { ok: false, reason: "multiple" };

  return { ok: true, tenantId: [...tenantIds][0]! };
}
