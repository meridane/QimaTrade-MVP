import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("product-request create route validates JSON shape and hides internal errors", () => {
  const source = readFileSync(
    `${process.cwd()}/app/api/product-requests/route.ts`,
    "utf8",
  );

  const parseBody = source.indexOf("parsedBody = await request.json()");
  const invalidJsonResponse = source.indexOf(
    'return NextResponse.json({ error: "INVALID_REQUEST_BODY" }, { status: 400 });',
  );
  const bodyShapeGuard = source.indexOf(
    'if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody))',
  );
  const bodyCast = source.indexOf(
    "const body = parsedBody as Record<string, unknown>;",
  );
  const outerCatch = source.lastIndexOf("  } catch {");
  const genericServerError = source.indexOf(
    'return NextResponse.json({ error: "Unable to create product request." }, { status: 500 });',
    outerCatch,
  );

  expect(parseBody).toBeGreaterThanOrEqual(0);
  expect(invalidJsonResponse).toBeGreaterThan(parseBody);
  expect(bodyShapeGuard).toBeGreaterThan(invalidJsonResponse);
  expect(bodyCast).toBeGreaterThan(bodyShapeGuard);
  expect(outerCatch).toBeGreaterThan(bodyCast);
  expect(genericServerError).toBeGreaterThan(outerCatch);
  expect(source.slice(outerCatch)).not.toContain("error.message");
  expect(source.slice(outerCatch)).not.toContain("error: message");
});
