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
