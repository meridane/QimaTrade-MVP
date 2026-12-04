import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parsePositiveOfferQuantity } from "../../lib/offers/create-offer-input";

test("offer quantity parser rejects non-string and non-positive runtime inputs", () => {
  const accepted: Array<[unknown, number]> = [
    ["1", 1],
    ["2.5", 2.5],
    ["1e2", 100],
  ];

  for (const [input, expected] of accepted) {
    expect(parsePositiveOfferQuantity(input)).toBe(expected);
  }

  const rejected: unknown[] = [
    undefined,
    null,
    true,
    false,
    [],
    [1],
    {},
    0,
    -1,
    "0",
    "-1",
    "",
    "   ",
    "not-a-number",
    "NaN",
    "Infinity",
    "-Infinity",
  ];

  for (const input of rejected) {
    expect(parsePositiveOfferQuantity(input)).toBeNull();
  }
});

test("createOffer validates the raw quantity before profile lookup and action dispatch", () => {
  const source = readFileSync(
    `${process.cwd()}/app/offers/actions.ts`,
    "utf8",
  );

  const quantityParser = source.indexOf("parsePositiveOfferQuantity(input.quantity)");
  const invalidQuantityGuard = source.indexOf("quantity === null", quantityParser);
  const profileLookup = source.indexOf("getCurrentProfile()", invalidQuantityGuard);
  const actionDispatch = source.indexOf("executeUniversalAction", profileLookup);

  expect(quantityParser).toBeGreaterThanOrEqual(0);
  expect(invalidQuantityGuard).toBeGreaterThan(quantityParser);
  expect(profileLookup).toBeGreaterThan(invalidQuantityGuard);
  expect(actionDispatch).toBeGreaterThan(profileLookup);
});
