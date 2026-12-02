import { expect, test } from "@playwright/test";
import { toPublicDecisionTreeSelectProductError } from "../../lib/decision-tree/select-product-public-errors";

test("Decision Tree select-product mapper preserves documented public errors", () => {
  const publicCases = [
    [new Error("UNAUTHENTICATED"), { status: 401, message: "UNAUTHENTICATED" }],
    [new Error("TENANT_MEMBERSHIP_REQUIRED"), { status: 403, message: "TENANT_MEMBERSHIP_REQUIRED" }],
    [new Error("SESSION_NOT_FOUND"), { status: 400, message: "SESSION_NOT_FOUND" }],
    [new Error("PRODUCT_MASTER_NOT_FOUND"), { status: 400, message: "PRODUCT_MASTER_NOT_FOUND" }],
    [new Error("PRODUCT_MASTER_NOT_IN_CLASSIFICATION"), { status: 400, message: "PRODUCT_MASTER_NOT_IN_CLASSIFICATION" }],
  ] as const;

  for (const [error, expected] of publicCases) {
    expect(toPublicDecisionTreeSelectProductError(error)).toEqual(expected);
  }
});

test("Decision Tree select-product mapper masks unknown and inherited error messages", () => {
  const generic = {
    status: 500,
    message: "Unable to select product master",
  };
  const privateMessage = "PRIVATE_POSTGREST_URL_AND_DATABASE_DIAGNOSTIC";

  expect(toPublicDecisionTreeSelectProductError(new Error(privateMessage))).toEqual(generic);
  expect(toPublicDecisionTreeSelectProductError({
    message: "UNAUTHENTICATED",
    details: "PRIVATE_POSTGREST_DETAILS",
    hint: "PRIVATE_POSTGREST_HINT",
  })).toEqual(generic);
  expect(toPublicDecisionTreeSelectProductError(new Error("UNAUTHENTICATED: private suffix"))).toEqual(generic);

  for (const inheritedKey of ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__"]) {
    expect(toPublicDecisionTreeSelectProductError(new Error(inheritedKey)), inheritedKey).toEqual(generic);
  }
});


test("Decision Tree select-product route rejects malformed JSON with a client error", async ({ request }) => {
  const response = await request.post("/api/decision-tree/select-product", {
    data: Buffer.from("{"),
    headers: { "content-type": "application/json" },
  });

  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: "Invalid request body" });
});

test("Decision Tree select-product route rejects non-object JSON bodies", async ({ request }) => {
  for (const body of [null, [], "select-product", 42, false]) {
    const response = await request.post("/api/decision-tree/select-product", {
      data: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    });

    expect(response.status(), JSON.stringify(body)).toBe(400);
    expect(await response.json()).toEqual({
      error: "sessionId and productMasterId are required",
    });
  }
});

test("Decision Tree select-product route rejects malformed UUID identifiers before Supabase access", async ({ request }) => {
  const validPayload = {
    sessionId: "77777777-7777-4777-8777-777777777777",
    productMasterId: "88888888-8888-4888-8888-888888888888",
  };
  const invalidIdentifiers = [
    ["sessionId", "not-a-uuid"],
    ["sessionId", "77777777-7777-4777-8777-77777777777g"],
    ["productMasterId", "not-a-uuid"],
    ["productMasterId", "88888888-8888-4888-8888-88888888888g"],
  ] as const;

  for (const [field, value] of invalidIdentifiers) {
    const response = await request.post("/api/decision-tree/select-product", {
      data: { ...validPayload, [field]: value },
    });

    expect(response.status(), field).toBe(400);
    expect(await response.json()).toEqual({
      error: "sessionId and productMasterId must be valid UUIDs",
    });
  }
});
