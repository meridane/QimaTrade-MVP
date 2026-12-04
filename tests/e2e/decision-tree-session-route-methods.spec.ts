import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Decision Tree session creation route exposes POST only", () => {
  const source = readFileSync("app/api/decision-tree/session/route.ts", "utf8");
  const exportedMethods = Array.from(
    source.matchAll(/export\s+async\s+function\s+([A-Z]+)\s*\(/g),
    (match) => match[1],
  ).sort();

  expect(exportedMethods).toEqual(["POST"]);
  expect(source).toContain("createDecisionSession(");
  expect(source).toContain("getCurrentUser()");
  expect(source).toContain("getTenantForUser(user.id)");
});
