import { expect, test } from "@playwright/test";
import { authenticatePage } from "./offer-test-auth";

const PRODUCT_MASTER_GATE_ID = "60000000-0000-4000-8000-00000000336";

test("offer draft form exposes accessible field names and native validation constraints", async ({ page, request }) => {
  await authenticatePage(page, request, `/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);
  await page.goto(`/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);

  const offerName = page.getByRole("textbox", { name: "Offer name" });
  const quantity = page.getByRole("spinbutton", { name: "Quantity" });
  const price = page.getByRole("spinbutton", { name: "Price" });
  const currency = page.getByRole("combobox", { name: "Currency" });

  await expect(offerName).toBeVisible();
  await expect(offerName).toHaveAttribute("required", "");
  await expect(quantity).toBeVisible();
  await expect(quantity).toHaveAttribute("required", "");
  await expect(quantity).toHaveAttribute("min", "0.000001");
  await expect(quantity).toHaveAttribute("step", "any");

  await expect(price).toBeVisible();
  await expect(price).not.toHaveAttribute("required");
  await expect(price).toHaveAttribute("min", "0");

  await expect(currency).toBeVisible();
  await expect(currency).toHaveValue("USD");
  await expect(currency.locator("option")).toHaveCount(5);
});


test("missing target market is announced and blocks API submission until selected", async ({ page, request }) => {
  await authenticatePage(page, request, `/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);
  await page.goto(`/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);

  const form = page.locator('form[action="/api/offers"]');
  await form.getByRole("textbox", { name: "Offer name" }).fill("QA offer missing target market");
  await form.getByRole("spinbutton", { name: "Quantity" }).fill("2");

  const geography = form.locator("#geography");
  await geography.click();
  await form
    .getByRole("group", { name: "Supplier geography options" })
    .getByRole("button", { name: "Morocco", exact: true })
    .click();

  let apiRequests = 0;
  let notifySecondRequest!: () => void;
  let releaseSecondResponse!: () => void;
  const secondRequestStarted = new Promise<void>((resolve) => {
    notifySecondRequest = resolve;
  });
  const secondResponseGate = new Promise<void>((resolve) => {
    releaseSecondResponse = resolve;
  });
  await page.route("**/api/offers", async (route) => {
    apiRequests += 1;
    if (apiRequests === 2) {
      notifySecondRequest();
      await secondResponseGate;
    }
    await route.fulfill({ status: 500, body: "Synthetic server failure" });
  });

  const market = form.locator("#market");
  // The accessible name changes to "Creating..." while the request is pending.
  const submit = form.locator('button[type="submit"]');
  await submit.click();

  await expect(market).toBeFocused();
  await expect(market).toHaveAttribute("aria-invalid", "true");
  await expect(market).toHaveAttribute("aria-describedby", "market-error");
  const marketError = form.locator("#market-error");
  await expect(marketError).toHaveText("Select a target market.");
  await expect(marketError).toHaveAttribute("aria-live", "assertive");
  expect(apiRequests).toBe(0);

  await market.click();
  await form
    .getByRole("group", { name: "Target market options" })
    .getByRole("button", { name: "South Korea", exact: true })
    .click();

  await expect(market).toHaveAttribute("aria-invalid", "false");
  await expect(market).not.toHaveAttribute("aria-describedby", "market-error");
  await expect(marketError).toHaveCount(0);

  await submit.click();
  const submissionAlert = form.locator('p[role="alert"]');
  await expect(submissionAlert).toHaveText(
    "We couldn't submit your offer. Please try again.",
  );
  await expect(submissionAlert).toHaveAttribute("aria-live", "assertive");

  try {
    await submit.click();
    await secondRequestStarted;
    await expect(form).toHaveAttribute("aria-busy", "true");
    await expect(submit).toBeDisabled();
    await expect(submissionAlert).toHaveCount(0);
    releaseSecondResponse();
    await expect(submissionAlert).toHaveText(
      "We couldn't submit your offer. Please try again.",
    );
    await expect(submissionAlert).toHaveAttribute("aria-live", "assertive");
    await expect(form).toHaveAttribute("aria-busy", "false");
    await expect(submit).toBeEnabled();
    expect(apiRequests).toBe(2);
  } finally {
    releaseSecondResponse();
  }
});


test("native required and minimum constraints block offer API submission", async ({ page, request }) => {
  await authenticatePage(page, request, `/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);
  await page.goto(`/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);

  const marketTrigger = page.getByRole("button", {
    name: "Target market: Select a target market",
  });
  await marketTrigger.click();
  await page
    .getByRole("group", { name: "Target market options" })
    .getByRole("button", { name: "South Korea", exact: true })
    .click();

  const geographyTrigger = page.getByRole("button", { name: /^Supplier geography: / });
  await geographyTrigger.click();
  await page
    .getByRole("group", { name: "Supplier geography options" })
    .getByRole("button", { name: "Morocco", exact: true })
    .click();

  const offerName = page.getByRole("textbox", { name: "Offer name" });
  const quantity = page.getByRole("spinbutton", { name: "Quantity" });
  const submit = page.getByRole("button", { name: "Create offer" });
  let apiRequests = 0;

  await page.route("**/api/offers", async (route) => {
    apiRequests += 1;
    await route.fulfill({ status: 500, body: "Unexpected invalid form submission" });
  });

  await offerName.fill("QA offer");
  await quantity.fill("0");
  await expect(submit).toBeEnabled();
  await submit.click();

  await expect(quantity).toBeFocused();
  expect(await quantity.evaluate((element) => (element as HTMLInputElement).validity.rangeUnderflow)).toBe(true);
  expect(apiRequests).toBe(0);

  await quantity.fill("1");
  await offerName.fill("");
  await submit.click();

  await expect(offerName).toBeFocused();
  expect(await offerName.evaluate((element) => (element as HTMLInputElement).validity.valueMissing)).toBe(true);
  expect(apiRequests).toBe(0);
});

test("commercial terms and documentation toggles expose pressed state and conditional custom fields", async ({ page, request }) => {
  await authenticatePage(page, request, `/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);
  await page.goto(`/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);

  const form = page.locator('form[action="/api/offers"]');
  const commercialTerms = form.getByRole("group", { name: "Commercial terms" });
  const fob = commercialTerms.getByRole("button", { name: "FOB", exact: true });

  await expect(fob).toHaveAttribute("aria-pressed", "false");
  await fob.click();
  await expect(fob).toHaveAttribute("aria-pressed", "true");
  await fob.click();
  await expect(fob).toHaveAttribute("aria-pressed", "false");

  await commercialTerms.getByRole("button", { name: "Other", exact: true }).click();
  const otherCommercialTerm = form.getByRole("textbox", { name: "Other commercial term" });
  await expect(otherCommercialTerm).toBeFocused();
  await otherCommercialTerm.fill("QA negotiated commercial term");

  const documentation = form.getByRole("group", { name: "Documentation available" });
  const otherDocumentation = documentation.getByRole("button", { name: "Other", exact: true });
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "false");
  await otherDocumentation.click();
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "true");

  const otherDocumentationInput = form.getByRole("textbox", { name: "Other documentation" });
  await expect(otherDocumentationInput).toBeVisible();
  await otherDocumentationInput.fill("QA supplemental certificate");

  await otherDocumentation.click();
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "false");
  await expect(otherDocumentationInput).toHaveCount(0);
});

test("commercial terms and documentation options support keyboard activation", async ({ page, request }) => {
  await authenticatePage(page, request, `/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);
  await page.goto(`/offers/new?productMasterId=${PRODUCT_MASTER_GATE_ID}`);

  const form = page.locator('form[action="/api/offers"]');
  const commercialTerms = form.getByRole("group", { name: "Commercial terms" });
  const fob = commercialTerms.getByRole("button", { name: "FOB", exact: true });

  await fob.focus();
  await expect(fob).toBeFocused();
  await expect(fob).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(fob).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect(fob).toHaveAttribute("aria-pressed", "false");

  const otherCommercial = commercialTerms.getByRole("button", { name: "Other", exact: true });
  await otherCommercial.focus();
  await page.keyboard.press("Enter");
  const otherCommercialInput = form.getByRole("textbox", { name: "Other commercial term" });
  await expect(otherCommercialInput).toBeFocused();

  const documentation = form.getByRole("group", { name: "Documentation available" });
  const otherDocumentation = documentation.getByRole("button", { name: "Other", exact: true });
  await otherDocumentation.focus();
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(otherDocumentation).toBeFocused();
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "true");

  const otherDocumentationInput = form.getByRole("textbox", { name: "Other documentation" });
  await expect(otherDocumentationInput).toBeVisible();
  await otherDocumentationInput.fill("Keyboard-selected supplemental certificate");

  await otherDocumentation.focus();
  await page.keyboard.press("Space");
  await expect(otherDocumentation).toHaveAttribute("aria-pressed", "false");
  await expect(otherDocumentationInput).toHaveCount(0);
});
