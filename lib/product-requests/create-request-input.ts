export type OptionalPositiveQuantityResult =
  | { ok: true; value: number | null }
  | { ok: false };

export function parseOptionalPositiveQuantity(
  value: unknown,
): OptionalPositiveQuantityResult {
  if (value === null || value === undefined || value === "") {
    return { ok: true, value: null };
  }

  if (typeof value !== "number" && typeof value !== "string") {
    return { ok: false };
  }

  const quantity = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false };
  }

  return { ok: true, value: quantity };
}
