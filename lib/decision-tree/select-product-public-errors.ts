type PublicDecisionTreeSelectProductError = {
  status: number;
  message: string;
};

const publicDecisionTreeSelectProductErrors: Record<string, PublicDecisionTreeSelectProductError> = {
  UNAUTHENTICATED: { status: 401, message: "UNAUTHENTICATED" },
  TENANT_MEMBERSHIP_REQUIRED: { status: 403, message: "TENANT_MEMBERSHIP_REQUIRED" },
  // Preserve the route's existing public status contract for these domain errors.
  SESSION_NOT_FOUND: { status: 400, message: "SESSION_NOT_FOUND" },
  PRODUCT_MASTER_NOT_FOUND: { status: 400, message: "PRODUCT_MASTER_NOT_FOUND" },
  PRODUCT_MASTER_NOT_IN_CLASSIFICATION: { status: 400, message: "PRODUCT_MASTER_NOT_IN_CLASSIFICATION" },
};

/**
 * Preserve documented select-product errors at the HTTP boundary.
 * Unknown Supabase/PostgREST and runtime diagnostics remain server-side.
 */
export function toPublicDecisionTreeSelectProductError(error: unknown): PublicDecisionTreeSelectProductError {
  const candidate = error instanceof Error ? error.message : "";
  if (Object.prototype.hasOwnProperty.call(publicDecisionTreeSelectProductErrors, candidate)) {
    return publicDecisionTreeSelectProductErrors[candidate];
  }

  return {
    status: 500,
    message: "Unable to select product master",
  };
}
