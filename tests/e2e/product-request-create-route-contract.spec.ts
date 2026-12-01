import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseOptionalPositiveQuantity } from "../../lib/product-requests/create-request-input";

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
  const quantityParser = source.indexOf("parseOptionalPositiveQuantity(body.quantity)");
  const quantityGuardResponse = source.indexOf(
    'return NextResponse.json({ error: "quantity must be a positive number" }, { status: 400 });',
    quantityParser,
  );
  const supabaseClient = source.indexOf("const supabase = await createSupabaseServerClient()");
  const outerCatch = source.lastIndexOf("  } catch {");
  const genericServerError = source.indexOf(
    'return NextResponse.json({ error: "Unable to create product request." }, { status: 500 });',
    outerCatch,
  );

  expect(parseBody).toBeGreaterThanOrEqual(0);
  expect(invalidJsonResponse).toBeGreaterThan(parseBody);
  expect(bodyShapeGuard).toBeGreaterThan(invalidJsonResponse);
  expect(bodyCast).toBeGreaterThan(bodyShapeGuard);
  expect(quantityParser).toBeGreaterThan(bodyCast);
  expect(quantityGuardResponse).toBeGreaterThan(quantityParser);
  expect(supabaseClient).toBeGreaterThan(quantityGuardResponse);
  expect(outerCatch).toBeGreaterThan(supabaseClient);
  expect(genericServerError).toBeGreaterThan(outerCatch);
  expect(source.slice(outerCatch)).not.toContain("error.message");
  expect(source.slice(outerCatch)).not.toContain("error: message");
});

test("product-request quantity parser accepts only optional finite positive scalar values", () => {
  const accepted: Array<[unknown, number | null]> = [
    [undefined, null],
    [null, null],
    ["", null],
    [2, 2],
    ["2.5", 2.5],
  ];

  for (const [input, value] of accepted) {
    expect(parseOptionalPositiveQuantity(input)).toEqual({ ok: true, value });
  }

  const rejected: unknown[] = [
    true,
    false,
    [],
    [1],
    {},
    0,
    -1,
    "0",
    "-1",
    " ",
    "not-a-number",
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];

  for (const input of rejected) {
    expect(parseOptionalPositiveQuantity(input)).toEqual({ ok: false });
  }
});
