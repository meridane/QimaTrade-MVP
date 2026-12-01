import { expect, test } from "@playwright/test";

const VALID_COMMAND = {
  sessionId: "77777777-7777-4777-8777-777777777777",
  nodeId: "44444444-4444-4444-8444-444444444444",
  field: "category",
  value: "allowed",
  expectedRevision: 0,
  clientCommandId: "88888888-8888-4888-8888-888888888881",
};

test("Decision Tree answer rejects malformed JSON before session or Supabase access", async ({ request }) => {
  const response = await request.post("/api/decision-tree/answer", {
    data: "{",
    headers: { "content-type": "application/json" },
  });

  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: "Invalid answer command" });
});

test("Decision Tree answer rejects non-object JSON bodies", async ({ request }) => {
  for (const body of [null, [], "answer", 42, false]) {
    const response = await request.post("/api/decision-tree/answer", {
      data: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    });

    expect(response.status(), JSON.stringify(body)).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid answer command" });
  }
});

test("Decision Tree answer rejects malformed UUID identifiers before session lookup", async ({ request }) => {
  for (const field of ["sessionId", "nodeId", "clientCommandId"] as const) {
    const response = await request.post("/api/decision-tree/answer", {
      data: { ...VALID_COMMAND, [field]: "not-a-uuid" },
    });

    expect(response.status(), field).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid answer command" });
  }
});

test("Decision Tree answer rejects invalid field, value, and revision before session lookup", async ({ request }) => {
  const invalidCommands = [
    { field: "other" },
    { field: null },
    { value: "" },
    { value: 42 },
    { expectedRevision: -1 },
    { expectedRevision: 0.5 },
    { expectedRevision: "0" },
  ];

  for (const invalid of invalidCommands) {
    const response = await request.post("/api/decision-tree/answer", {
      data: { ...VALID_COMMAND, ...invalid },
    });

    expect(response.status(), JSON.stringify(invalid)).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid answer command" });
  }
});

test("Decision Tree answer enforces PostgreSQL int4 revision bounds before session lookup", async ({ request }) => {
  for (const expectedRevision of [2_147_483_648, Number.MAX_SAFE_INTEGER]) {
    const response = await request.post("/api/decision-tree/answer", {
      data: { ...VALID_COMMAND, expectedRevision },
    });

    expect(response.status(), String(expectedRevision)).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid answer command" });
  }

  const maxInt4Response = await request.post("/api/decision-tree/answer", {
    data: { ...VALID_COMMAND, expectedRevision: 2_147_483_647 },
  });

  expect(maxInt4Response.status()).toBe(401);
  expect(await maxInt4Response.json()).toEqual({ error: "UNAUTHENTICATED" });
});
