type PublicDecisionTreeAnswerError = {
  status: number;
  message: string;
};

const publicDecisionTreeAnswerErrors: Record<string, PublicDecisionTreeAnswerError> = {
  UNAUTHENTICATED: { status: 401, message: "UNAUTHENTICATED" },
  TENANT_MEMBERSHIP_REQUIRED: { status: 403, message: "TENANT_MEMBERSHIP_REQUIRED" },
  CONCURRENCY_CONFLICT: { status: 409, message: "CONCURRENCY_CONFLICT" },
  CURRENT_NODE_CONFLICT: { status: 409, message: "CURRENT_NODE_CONFLICT" },
  NO_VALID_TRANSITION: { status: 400, message: "NO_VALID_TRANSITION" },
  // Preserve existing public domain codes and their current HTTP status.
  SESSION_NOT_FOUND: { status: 500, message: "SESSION_NOT_FOUND" },
  TREE_ENTRY_NODE_MISSING: { status: 500, message: "TREE_ENTRY_NODE_MISSING" },
};

/**
 * Preserve only documented Decision Tree answer errors across the HTTP boundary.
 * Supabase/PostgREST diagnostics and arbitrary runtime messages stay server-side.
 */
export function toPublicDecisionTreeAnswerError(error: unknown): PublicDecisionTreeAnswerError {
  const candidate = error instanceof Error ? error.message : "";
  if (Object.prototype.hasOwnProperty.call(publicDecisionTreeAnswerErrors, candidate)) {
    return publicDecisionTreeAnswerErrors[candidate];
  }
  return {
    status: 500,
    message: "Unable to submit answer",
  };
}
