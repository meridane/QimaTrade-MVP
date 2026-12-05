import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { POST } from "../../app/api/actions/create-offer/route";

type MockRequest = { path: string; query: string; body?: Record<string, unknown>; authorization?: string; redirect?: RequestRedirect };
type CreateOfferReplayState = {
  committed: boolean;
  result: Record<string, unknown> | null;
  createCount: number;
  replayCount: number;
  firstRpcInput: Record<string, unknown> | null;
  replayRpcInput: Record<string, unknown> | null;
};

test.describe.configure({ mode: "serial" });

async function postCreateOffer(
  currency: unknown,
  overrides: Record<string, unknown> = {},
  rawBody?: string,
  membershipRows: unknown = [{ tenant_id: "20000000-0000-4000-8000-000000000001" }],
  rpcStatus = "succeeded",
  authorizationHeader: string | null = "Bearer qima-route-test-token",
  authStatus: number | "network-error" = 200,
  membershipStatus: number | "network-error" = 200,
  profileStatus: number | "network-error" = 200,
  profileActorId: unknown = "30000000-0000-4000-8000-000000000001",
  profileMissing = false,
  createOfferRpcHttpStatus = 200,
  getActionDefinitionRpcHttpStatus = 200,
  actionDefinition: unknown = {
    action_key: "CREATE_OFFER",
    version: 1,
    status: "published",
  },
  createOfferRpcErrorMessage = "CREATE_OFFER RPC unavailable",
  getActionDefinitionRpcErrorMessage = "Action definition lookup unavailable",
  createOfferRpcErrorDetails: string | null = null,
  createOfferRpcErrorHint: string | null = null,
  getActionDefinitionRpcErrorDetails: string | null = null,
  getActionDefinitionRpcErrorHint: string | null = null,
  getActionDefinitionRpcTransportError = false,
  createOfferRpcTransportFailureAfterCommit = false,
  createOfferReplayState?: CreateOfferReplayState,
) {
  process.env.NEXT_PUBLIC_SUPABASE_URL ??= "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "ci-placeholder-anon-key";

  const originalFetch = globalThis.fetch;
  const originalWebSocket = globalThis.WebSocket;
  const requests: MockRequest[] = [];
  const demandId = "50000000-0000-4000-8000-000000000001";
  const requestOverrides = { ...overrides };
  const authNullPayloadOverrideKey = "__authNullPayload";
  const authNullPayload = requestOverrides[authNullPayloadOverrideKey] === true;
  delete requestOverrides[authNullPayloadOverrideKey];
  const authMalformedPayloadOverrideKey = "__authMalformedPayload";
  const authMalformedPayload = requestOverrides[authMalformedPayloadOverrideKey] === true;
  delete requestOverrides[authMalformedPayloadOverrideKey];
  const authUserIdOverrideKey = "__authUserIdOverride";
  const hasAuthUserIdOverride = Object.prototype.hasOwnProperty.call(requestOverrides, authUserIdOverrideKey);
  const authUserIdOverride = requestOverrides[authUserIdOverrideKey];
  delete requestOverrides[authUserIdOverrideKey];
  const rpcResultOverrideKey = "__rpcResultOverride";
  const hasRpcResultOverride = Object.prototype.hasOwnProperty.call(requestOverrides, rpcResultOverrideKey);
  const rpcResultOverride = requestOverrides[rpcResultOverrideKey];
  delete requestOverrides[rpcResultOverrideKey];

  // Supabase creates a Realtime client even though this route only uses Auth and REST.
  // Node 20 in CI has no native WebSocket; provide a harmless constructor for this isolated test.
  if (typeof globalThis.WebSocket === "undefined") {
    globalThis.WebSocket = class MockWebSocket {} as unknown as typeof WebSocket;
  }

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlString =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(urlString);
    const request = input instanceof Request ? input : null;
    const rawBody = init?.body ?? (request ? await request.clone().text() : undefined);
    let body: Record<string, unknown> | undefined;
    if (typeof rawBody === "string" && rawBody.length > 0) {
      try {
        body = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        body = undefined;
      }
    }
    const headers = new Headers(init?.headers ?? request?.headers);
    requests.push({ path: url.pathname, query: url.search, body, authorization: headers.get("authorization") ?? undefined, redirect: init?.redirect ?? request?.redirect });

    if (url.pathname === "/auth/v1/user") {
      if (authStatus === "network-error") {
        throw new Error("ECONNRESET: Auth network connection reset");
      }
      if (authStatus !== 200) {
        if (authStatus === 304) {
          return new Response(null, { status: authStatus });
        }
        const authError = authStatus === 401
          ? { message: "Invalid JWT", code: "bad_jwt" }
          : { message: "Auth service unavailable", code: "server_error" };
        return Response.json(authError, { status: authStatus });
      }
      if (authNullPayload) return Response.json(null);
      if (authMalformedPayload) {
        return new Response("AUTH_MALFORMED_JSON_PRIVATE_SENTINEL", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      const authUser: Record<string, unknown> = {
        id: "40000000-0000-4000-8000-000000000001",
        aud: "authenticated",
        role: "authenticated",
        email: "qima-route-test@example.invalid",
      };
      if (hasAuthUserIdOverride) {
        if (authUserIdOverride === undefined) delete authUser.id;
        else authUser.id = authUserIdOverride;
      }
      return Response.json(authUser);
    }
    if (url.pathname === "/rest/v1/profiles") {
      if (profileStatus === "network-error") {
        throw new Error("ECONNRESET: PROFILE_LOOKUP_TRANSPORT_PRIVATE_SENTINEL");
      }
      if (profileStatus !== 200) {
        return Response.json(
          {
            message: "Profile lookup failed: PROFILE_LOOKUP_PRIVATE_SENTINEL",
            code: "XX000",
            details: "PROFILE_DETAILS_PRIVATE_SENTINEL",
            hint: "PROFILE_HINT_PRIVATE_SENTINEL",
          },
          { status: profileStatus },
        );
      }
      if (profileMissing) return Response.json(null);
      return Response.json(profileActorId ? { actor_id: profileActorId } : {});
    }
    if (url.pathname === "/rest/v1/dt_memberships") {
      if (membershipStatus === "network-error") {
        throw new Error("ECONNRESET: MEMBERSHIP_LOOKUP_TRANSPORT_PRIVATE_SENTINEL");
      }
      if (membershipStatus !== 200) {
        return Response.json(
          {
            message: "Membership lookup failed: MEMBERSHIP_LOOKUP_PRIVATE_SENTINEL",
            code: "XX000",
            details: "MEMBERSHIP_DETAILS_PRIVATE_SENTINEL",
            hint: "MEMBERSHIP_HINT_PRIVATE_SENTINEL",
          },
          { status: membershipStatus },
        );
      }
      return Response.json(membershipRows);
    }
    if (url.pathname === "/rest/v1/rpc/get_action_definition_v1") {
      if (getActionDefinitionRpcTransportError) {
        throw new Error("ECONNRESET: GET_ACTION_DEFINITION_TRANSPORT_PRIVATE_SENTINEL");
      }
      if (getActionDefinitionRpcHttpStatus !== 200) {
        return Response.json(
          {
            message: getActionDefinitionRpcErrorMessage,
            code: "XX000",
            details: getActionDefinitionRpcErrorDetails,
            hint: getActionDefinitionRpcErrorHint,
          },
          { status: getActionDefinitionRpcHttpStatus },
        );
      }
      return Response.json(actionDefinition);
    }
    if (url.pathname === "/rest/v1/rpc/execute_create_offer_v1") {
      if (createOfferRpcHttpStatus !== 200) {
        return Response.json(
          { message: createOfferRpcErrorMessage, code: "XX000", details: createOfferRpcErrorDetails, hint: createOfferRpcErrorHint },
          { status: createOfferRpcHttpStatus },
        );
      }
      if (createOfferReplayState?.committed) {
        createOfferReplayState.replayCount += 1;
        createOfferReplayState.replayRpcInput = body ?? {};
        if (
          JSON.stringify(createOfferReplayState.replayRpcInput) !==
          JSON.stringify(createOfferReplayState.firstRpcInput)
        ) {
          return Response.json(
            { message: "IDEMPOTENCY_KEY_REUSE", code: "XX000" },
            { status: 400 },
          );
        }
        return Response.json(createOfferReplayState.result);
      }
      const rpcResult = hasRpcResultOverride
        ? rpcResultOverride
        : {
            executionId: "10000000-0000-4000-8000-000000000001",
            status: rpcStatus,
            objectId: demandId,
            result: { offerId: "70000000-0000-4000-8000-000000000001" },
          };
      if (createOfferRpcTransportFailureAfterCommit && !createOfferReplayState) {
        throw new Error("QA304 replay state is required for a post-commit response loss");
      }
      if (createOfferReplayState && !createOfferReplayState.committed) {
        // Model the durable idempotency record for both a successful response and a lost response.
        createOfferReplayState.committed = true;
        createOfferReplayState.createCount += 1;
        createOfferReplayState.firstRpcInput = body ?? {};
        createOfferReplayState.result = rpcResult as Record<string, unknown>;
      }
      if (createOfferRpcTransportFailureAfterCommit) {
        throw new Error("ECONNRESET: CREATE_OFFER_RESPONSE_LOST_AFTER_COMMIT_PRIVATE_SENTINEL");
      }
      return Response.json(rpcResult);
    }

    return Response.json({ message: `Unexpected mocked request: ${url.pathname}` }, { status: 500 });
  }) as typeof fetch;

  try {
    const response = await POST(
      new Request("https://qima.test/api/actions/create-offer", {
        method: "POST",
        headers: {
          ...(authorizationHeader === null ? {} : { authorization: authorizationHeader }),
          "content-type": "application/json",
        },
        body: rawBody ?? JSON.stringify({
          name: "Currency contract fixture",
          demandId,
          productMasterId: "60000000-0000-4000-8000-000000000001",
          quantity: 1,
          price: 10,
          currency,
          ...requestOverrides,
        }),
      }),
    );

    return {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
      wwwAuthenticate: response.headers.get("www-authenticate"),
      requests,
    };
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.WebSocket = originalWebSocket;
  }
}


test("CREATE_OFFER route rejects missing or non-Bearer authorization before database access", async () => {
  for (const authorizationHeader of [null, "Basic invalid-token"]) {
    const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", authorizationHeader);

    expect(result.status, String(authorizationHeader)).toBe(401);
    expect(result.body, String(authorizationHeader)).toMatchObject({ error: "UNAUTHENTICATED" });
    expect(result.requests, String(authorizationHeader)).toEqual([]);
  }
});

test("CREATE_OFFER route enforces the RFC 6750 b64token grammar before Auth", async () => {
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const validHeaders = [
    {
      label: "mixed-case scheme, multiple SP separators, allowed token characters and trailing padding",
      header: "bEaReR    QIMA-token._~+/==",
      forwarded: "Bearer QIMA-token._~+/==",
    },
    {
      label: "single SP separator and trailing padding",
      header: "Bearer qima-token=",
      forwarded: "Bearer qima-token=",
    },
  ];

  for (const fixture of validHeaders) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      fixture.header,
    );

    expect(result.status, fixture.label).toBe(200);
    expect(result.requests.map((request) => request.path), fixture.label).toEqual(expectedPaths);
    expect(result.requests[0].authorization, fixture.label).toBe(fixture.forwarded);
    expect(
      result.requests.every((request) => request.authorization === fixture.forwarded),
      fixture.label,
    ).toBe(true);
  }

  const invalidHeaders = [
    { label: "padding before the end of the token", header: "Bearer qima=token" },
    { label: "comma outside the token grammar", header: "Bearer qima,token" },
    { label: "colon outside the token grammar", header: "Bearer qima:token" },
    { label: "percent escape outside the token grammar", header: "Bearer qima%20token" },
    { label: "embedded whitespace in the token", header: "Bearer qima token" },
    { label: "empty credential", header: "Bearer" },
    { label: "padding without a token", header: "Bearer =" },
  ];

  for (const fixture of invalidHeaders) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      fixture.header,
    );

    expect(result.status, fixture.label).toBe(401);
    expect(result.body, fixture.label).toEqual({ error: "UNAUTHENTICATED" });
    expect(result.wwwAuthenticate, fixture.label).toBe('Bearer realm="qimatrade"');
    expect(result.requests, fixture.label).toEqual([]);
  }
});

test("CREATE_OFFER route fails closed after Auth rejects a normalized mixed-case Bearer token", async () => {
  const rejectedToken = "syntactically-valid-but-rejected-token";
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "bEaReR    syntactically-valid-but-rejected-token",
    401,
  );

  expect(result.status).toBe(401);
  expect(result.body).toMatchObject({ error: "UNAUTHENTICATED" });

  const authRequests = result.requests.filter((request) => request.path === "/auth/v1/user");
  expect(authRequests).toHaveLength(1);
  expect(authRequests[0].authorization).toBe(`Bearer ${rejectedToken}`);

  const profileRequests = result.requests.filter((request) => request.path === "/rest/v1/profiles");
  const membershipRequests = result.requests.filter((request) => request.path === "/rest/v1/dt_memberships");
  const rpcRequests = result.requests.filter((request) => request.path.startsWith("/rest/v1/rpc/"));
  expect(profileRequests).toHaveLength(0);
  expect(membershipRequests).toHaveLength(0);
  expect(rpcRequests).toHaveLength(0);
  expect(result.requests).toHaveLength(1);
});

test("CREATE_OFFER route masks a null Auth user payload as an Auth service failure", async () => {
  const result = await postCreateOffer("USD", { __authNullPayload: true });

  expect(result.status).toBe(503);
  expect(result.body).toEqual({ error: "AUTH_SERVICE_UNAVAILABLE" });
  expect(result.wwwAuthenticate).toBeNull();
  expect(result.requests.map((request) => request.path)).toEqual(["/auth/v1/user"]);
});

test("CREATE_OFFER route masks malformed Auth JSON as an Auth service failure", async () => {
  const result = await postCreateOffer("USD", { __authMalformedPayload: true });

  expect(result.status).toBe(503);
  expect(result.body).toEqual({ error: "AUTH_SERVICE_UNAVAILABLE" });
  expect(JSON.stringify(result.body)).not.toContain("AUTH_MALFORMED_JSON_PRIVATE_SENTINEL");
  expect(result.wwwAuthenticate).toBeNull();
  expect(result.requests.map((request) => request.path)).toEqual(["/auth/v1/user"]);
  expect(result.requests[0].authorization).toBe("Bearer qima-route-test-token");
});

test("CREATE_OFFER route rejects Auth user payloads without a canonical UUID before profile lookup", async () => {
  const invalidUserIds: Array<{ label: string; value: unknown }> = [
    { label: "missing user id", value: undefined },
    { label: "null user id", value: null },
    { label: "empty user id", value: "" },
    { label: "non-UUID user id", value: "AUTH_USER_ID_PRIVATE_SENTINEL" },
    { label: "numeric user id", value: 123 },
    { label: "UUID with surrounding whitespace", value: " 6ba7b810-9dad-11d1-80b4-00c04fd430c8 " },
    { label: "UUID without hyphens", value: "6ba7b8109dad11d180b400c04fd430c8" },
    { label: "braced UUID", value: "{6ba7b810-9dad-11d1-80b4-00c04fd430c8}" },
    { label: "UUID with incorrect group length", value: "6ba7b810-9dad-11d1-80b4-00c04fd430c" },
    { label: "UUID with non-hex character", value: "550e8400-e29b-41d4-a716-44665544000g" },
  ];

  for (const fixture of invalidUserIds) {
    const result = await postCreateOffer("USD", { __authUserIdOverride: fixture.value });

    expect(result.status, fixture.label).toBe(503);
    expect(result.body, fixture.label).toEqual({ error: "AUTH_SERVICE_UNAVAILABLE" });
    expect(JSON.stringify(result.body), fixture.label).not.toContain("AUTH_USER_ID_PRIVATE_SENTINEL");
    expect(result.wwwAuthenticate, fixture.label).toBeNull();
    expect(result.requests.map((request) => request.path), fixture.label).toEqual(["/auth/v1/user"]);
    expect(result.requests[0].authorization, fixture.label).toBe("Bearer qima-route-test-token");
  }
});

test("CREATE_OFFER route accepts canonical UUIDs across versions and hex casing", async () => {
  const validUserIds = [
    { label: "UUID v1", value: "6ba7b810-9dad-11d1-80b4-00c04fd430c8" },
    { label: "UUID v7", value: "018f47a2-7c00-7abc-8def-0123456789ab" },
    { label: "uppercase canonical UUID", value: "550E8400-E29B-41D4-A716-446655440000" },
  ];
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];

  for (const fixture of validUserIds) {
    const result = await postCreateOffer("USD", { __authUserIdOverride: fixture.value });

    expect(result.status, fixture.label).toBe(200);
    expect(result.requests.map((request) => request.path), fixture.label).toEqual(expectedPaths);
    expect(
      result.requests.find((request) => request.path === "/rest/v1/profiles")?.query,
      fixture.label,
    ).toContain(`auth_user_id=eq.${fixture.value}`);
    expect(
      result.requests.find((request) => request.path === "/rest/v1/dt_memberships")?.query,
      fixture.label,
    ).toContain(`user_id=eq.${fixture.value}`);
    expect(result.requests.every((request) => request.authorization === "Bearer qima-route-test-token"), fixture.label).toBe(true);
  }
});

test("CREATE_OFFER 401 responses include an RFC 6750 challenge without changing the JSON contract", async () => {
  const missingCredential = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", null);
  expect(missingCredential.status).toBe(401);
  expect(missingCredential.body).toEqual({ error: "UNAUTHENTICATED" });
  expect(missingCredential.wwwAuthenticate).toBe('Bearer realm="qimatrade"');
  expect(missingCredential.requests).toEqual([]);

  const malformedCredential = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", "Basic invalid-token");
  expect(malformedCredential.status).toBe(401);
  expect(malformedCredential.body).toEqual({ error: "UNAUTHENTICATED" });
  expect(malformedCredential.wwwAuthenticate).toBe('Bearer realm="qimatrade"');
  expect(malformedCredential.requests).toEqual([]);

  const rejectedCredential = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer syntactically-valid-but-rejected-token",
    401,
  );
  expect(rejectedCredential.status).toBe(401);
  expect(rejectedCredential.body).toEqual({ error: "UNAUTHENTICATED" });
  expect(rejectedCredential.wwwAuthenticate).toBe(
    'Bearer realm="qimatrade", error="invalid_token"',
  );
  expect(rejectedCredential.requests.map((request) => request.path)).toEqual(["/auth/v1/user"]);

  for (const authStatus of [400, 403]) {
    const rejectedClientCredential = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer syntactically-valid-but-forbidden-token",
      authStatus,
    );
    expect(rejectedClientCredential.status, String(authStatus)).toBe(401);
    expect(rejectedClientCredential.body, String(authStatus)).toEqual({ error: "UNAUTHENTICATED" });
    expect(rejectedClientCredential.wwwAuthenticate, String(authStatus)).toBe('Bearer realm="qimatrade"');
    expect(rejectedClientCredential.requests.map((request) => request.path), String(authStatus)).toEqual(["/auth/v1/user"]);
  }

});

test("CREATE_OFFER route does not follow real Supabase Auth redirects", async () => {
  const serverRequests: string[] = [];
  let redirectTargetHits = 0;
  let redirectStatus: 301 | 302 | 303 | 307 | 308 = 302;
  const server = createServer((request, response) => {
    const path = request.url ?? "/";
    serverRequests.push(path);

    if (path === "/auth/v1/user") {
      response.writeHead(redirectStatus, {
        Location: "/redirect-target",
        "Content-Type": "application/json",
      });
      response.end(JSON.stringify({ message: "Auth redirect fixture" }));
      return;
    }

    if (path === "/redirect-target") {
      redirectTargetHits += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        id: "40000000-0000-4000-8000-000000000001",
        aud: "authenticated",
        role: "authenticated",
        email: "redirect-target@example.invalid",
      }));
      return;
    }

    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Unexpected local fixture request" }));
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Could not resolve the local Auth redirect fixture address");
  }

  const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const originalWebSocket = globalThis.WebSocket;

  if (typeof globalThis.WebSocket === "undefined") {
    globalThis.WebSocket = class MockWebSocket {} as unknown as typeof WebSocket;
  }
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${address.port}`;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "ci-placeholder-anon-key";

  try {
    // Cover Fetch's method-rewriting (301/302/303) and method-preserving (307/308) redirects.
    for (const status of [301, 302, 303, 307, 308] as const) {
      redirectStatus = status;
      serverRequests.length = 0;
      redirectTargetHits = 0;

      const response = await POST(
        new Request("http://qima.test/api/actions/create-offer", {
          method: "POST",
          headers: {
            authorization: "Bearer qima-native-redirect-test-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            name: "Native Auth redirect fixture",
            demandId: "50000000-0000-4000-8000-000000000001",
            productMasterId: "60000000-0000-4000-8000-000000000001",
            quantity: 1,
            price: 10,
            currency: "USD",
          }),
        }),
      );

      expect(response.status, `Auth HTTP ${status}`).toBe(503);
      expect(await response.json(), `Auth HTTP ${status}`).toEqual({
        error: "AUTH_SERVICE_UNAVAILABLE",
      });
      expect(serverRequests, `Auth HTTP ${status}`).toEqual(["/auth/v1/user"]);
      expect(redirectTargetHits, `Auth HTTP ${status}`).toBe(0);
    }
  } finally {
    if (originalSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;

    if (originalAnonKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;

    globalThis.WebSocket = originalWebSocket;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("CREATE_OFFER route does not follow real Supabase REST profile redirects", async () => {
  const serverRequests: string[] = [];
  let redirectTargetHits = 0;
  let redirectStatus: 301 | 302 | 303 | 307 | 308 = 302;
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    serverRequests.push(path);

    if (path === "/auth/v1/user") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        id: "40000000-0000-4000-8000-000000000001",
        aud: "authenticated",
        role: "authenticated",
        email: "profile-redirect@example.invalid",
      }));
      return;
    }

    if (path === "/rest/v1/profiles") {
      response.writeHead(redirectStatus, {
        Location: "/redirect-target",
        "Content-Type": "application/json",
      });
      response.end(JSON.stringify({ message: "Profile redirect fixture" }));
      return;
    }

    if (path === "/redirect-target") {
      redirectTargetHits += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ actor_id: "30000000-0000-4000-8000-000000000001" }));
      return;
    }

    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Unexpected local fixture request" }));
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Could not resolve the local REST redirect fixture address");
  }

  const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const originalWebSocket = globalThis.WebSocket;

  if (typeof globalThis.WebSocket === "undefined") {
    globalThis.WebSocket = class MockWebSocket {} as unknown as typeof WebSocket;
  }
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${address.port}`;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "ci-placeholder-anon-key";

  try {
    // The same manual-redirect policy must protect PostgREST requests, not only Auth.
    for (const status of [301, 302, 303, 307, 308] as const) {
      redirectStatus = status;
      serverRequests.length = 0;
      redirectTargetHits = 0;

      const response = await POST(
        new Request("http://qima.test/api/actions/create-offer", {
          method: "POST",
          headers: {
            authorization: "Bearer qima-native-profile-redirect-test-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            name: "Native profile redirect fixture",
            demandId: "50000000-0000-4000-8000-000000000001",
            productMasterId: "60000000-0000-4000-8000-000000000001",
            quantity: 1,
            price: 10,
            currency: "USD",
          }),
        }),
      );

      expect(response.status, `Profile HTTP ${status}`).toBe(500);
      expect(await response.json(), `Profile HTTP ${status}`).toEqual({
        error: "PROFILE_LOOKUP_FAILED",
      });
      expect(serverRequests, `Profile HTTP ${status}`).toEqual([
        "/auth/v1/user",
        "/rest/v1/profiles",
      ]);
      expect(redirectTargetHits, `Profile HTTP ${status}`).toBe(0);
    }
  } finally {
    if (originalSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;

    if (originalAnonKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;

    globalThis.WebSocket = originalWebSocket;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("CREATE_OFFER route does not follow real Supabase REST membership redirects", async () => {
  const serverRequests: string[] = [];
  let redirectTargetHits = 0;
  let redirectStatus: 301 | 302 | 303 | 307 | 308 = 302;
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    serverRequests.push(path);

    if (path === "/auth/v1/user") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        id: "40000000-0000-4000-8000-000000000001",
        aud: "authenticated",
        role: "authenticated",
        email: "membership-redirect@example.invalid",
      }));
      return;
    }

    if (path === "/rest/v1/profiles") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ actor_id: "30000000-0000-4000-8000-000000000001" }));
      return;
    }

    if (path === "/rest/v1/dt_memberships") {
      response.writeHead(redirectStatus, {
        Location: "/redirect-target",
        "Content-Type": "application/json",
      });
      response.end(JSON.stringify({ message: "Membership redirect fixture" }));
      return;
    }

    if (path === "/redirect-target") {
      redirectTargetHits += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify([
        { tenant_id: "20000000-0000-4000-8000-000000000001" },
      ]));
      return;
    }

    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Unexpected local fixture request" }));
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Could not resolve the local membership redirect fixture address");
  }

  const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const originalWebSocket = globalThis.WebSocket;

  if (typeof globalThis.WebSocket === "undefined") {
    globalThis.WebSocket = class MockWebSocket {} as unknown as typeof WebSocket;
  }
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${address.port}`;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "ci-placeholder-anon-key";

  try {
    // Membership rows are authorization input; a redirect target must never supply them.
    for (const status of [301, 302, 303, 307, 308] as const) {
      redirectStatus = status;
      serverRequests.length = 0;
      redirectTargetHits = 0;

      const response = await POST(
        new Request("http://qima.test/api/actions/create-offer", {
          method: "POST",
          headers: {
            authorization: "Bearer qima-native-membership-redirect-test-token",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            name: "Native membership redirect fixture",
            demandId: "50000000-0000-4000-8000-000000000001",
            productMasterId: "60000000-0000-4000-8000-000000000001",
            quantity: 1,
            price: 10,
            currency: "USD",
          }),
        }),
      );

      expect(response.status, `Membership HTTP ${status}`).toBe(500);
      expect(await response.json(), `Membership HTTP ${status}`).toEqual({
        error: "TENANT_MEMBERSHIP_LOOKUP_FAILED",
      });
      expect(serverRequests, `Membership HTTP ${status}`).toEqual([
        "/auth/v1/user",
        "/rest/v1/profiles",
        "/rest/v1/dt_memberships",
      ]);
      expect(redirectTargetHits, `Membership HTTP ${status}`).toBe(0);
    }
  } finally {
    if (originalSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;

    if (originalAnonKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;

    globalThis.WebSocket = originalWebSocket;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("CREATE_OFFER route maps non-credential Auth upstream failures and transport exceptions to a generic 503", async () => {
  const bearer = "Bearer syntactically-valid-token";

  for (const authStatus of [300, 301, 302, 303, 304, 307, 308, 404, 408, 422, 429, 451, 499, 500, 501, 502, 503, 504, 505, 599, "network-error"] as const) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      authStatus,
    );

    expect(result.status, String(authStatus)).toBe(503);
    expect(result.body, String(authStatus)).toEqual({ error: "AUTH_SERVICE_UNAVAILABLE" });
    expect(result.wwwAuthenticate, String(authStatus)).toBeNull();
    expect(JSON.stringify(result.body), String(authStatus)).not.toMatch(
      /ECONNRESET|Auth service unavailable|PRIVATE_SENTINEL/i,
    );

    const authRequests = result.requests.filter((request) => request.path === "/auth/v1/user");
    expect(authRequests.length, String(authStatus)).toBeGreaterThan(0);
    expect(authRequests.every((request) => request.redirect === "manual"), String(authStatus)).toBe(true);
    expect(result.requests.every((request) => request.path === "/auth/v1/user"), String(authStatus)).toBe(true);
    expect(result.requests.every((request) => request.authorization === bearer), String(authStatus)).toBe(true);
  }
});

test("CREATE_OFFER route accepts case-insensitive Bearer schemes", async () => {
  for (const authorizationHeader of ["bearer qima-route-test-token", "bEaReR qima-route-test-token"]) {
    const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", authorizationHeader);

    expect(result.status, authorizationHeader).toBe(200);
    expect(
      result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
      authorizationHeader,
    ).toBe(true);
  }
});

test("CREATE_OFFER route canonicalizes repeated spaces in Bearer headers for Auth and REST", async () => {
  const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", "Bearer   qima-route-test-token");

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const authRequest = result.requests.find((request) => request.path === "/auth/v1/user");
  const profileRequest = result.requests.find((request) => request.path === "/rest/v1/profiles");
  expect(authRequest?.authorization).toBe("Bearer qima-route-test-token");
  expect(profileRequest?.authorization).toBe("Bearer qima-route-test-token");
  expect(result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1")).toBe(true);
});

test("CREATE_OFFER route rejects Bearer schemes without a credential before any Supabase request", async () => {
  // Request/Headers trims trailing HTTP whitespace, so exercise the bare scheme directly.
  for (const authorizationHeader of ["Bearer", "bEaReR"]) {
    const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", authorizationHeader);

    expect(result.status, authorizationHeader).toBe(401);
    expect(result.body, authorizationHeader).toMatchObject({ error: "UNAUTHENTICATED" });
    expect(result.requests, authorizationHeader).toEqual([]);
  }
});

test("CREATE_OFFER route rejects tab-separated Bearer credentials before any Supabase request", async () => {
  // WHATWG Headers preserves an interior HTAB; it is not the required SP separator.
  const invalidHeaders = [
    { label: "HTAB separator", value: `Bearer${String.fromCharCode(9)}qima-route-test-token` },
    { label: "SP followed by HTAB", value: `Bearer ${String.fromCharCode(9)}qima-route-test-token` },
  ];

  for (const { label, value } of invalidHeaders) {
    const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded", value);

    expect(result.status, label).toBe(401);
    expect(result.body, label).toMatchObject({ error: "UNAUTHENTICATED" });
    expect(result.requests, label).toEqual([]);
  }
});

test("CREATE_OFFER route enforces RFC 6750 b64token syntax before any Supabase request", async () => {
  const invalidCredentials = [
    "qima,route-test-token",
    "qima:route-test-token",
    "qima=route=test-token",
  ];

  for (const credential of invalidCredentials) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer " + credential,
    );

    expect(result.status, credential).toBe(401);
    expect(result.body, credential).toMatchObject({ error: "UNAUTHENTICATED" });
    expect(result.requests, credential).toEqual([]);
  }

  const validToken = "qima.route_test~token+value/segment==";
  const validResult = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer " + validToken,
  );

  expect(validResult.status).toBe(200);
  const authRequest = validResult.requests.find((request) => request.path === "/auth/v1/user");
  expect(authRequest?.authorization).toBe("Bearer " + validToken);
});

test("CREATE_OFFER route preserves the succeeded execution result and maps it to HTTP 200", async () => {
  const result = await postCreateOffer("USD", {}, undefined, undefined, "succeeded");

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.body).toEqual({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(result.wwwAuthenticate).toBeNull();

  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
});

test("CREATE_OFFER route preserves the failed execution result and maps it to HTTP 409", async () => {
  const result = await postCreateOffer("USD", {}, undefined, undefined, "failed");

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(409);
  expect(result.body).toEqual({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "failed",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(result.wwwAuthenticate).toBeNull();

  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
});

test("CREATE_OFFER route replays the minimal FAILED terminal fallback unchanged and maps both attempts to HTTP 409", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa429-failed-replay-http-contract";
  const failedReplayResult = {
    executionId: "10000000-0000-4000-8000-000000000063",
    status: "failed",
  };
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = () =>
    postCreateOffer(
      "USD",
      { idempotencyKey, __rpcResultOverride: failedReplayResult },
      undefined,
      undefined,
      "failed",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      false,
      replayState,
    );

  const firstAttempt = await invoke();
  expect(firstAttempt.status, JSON.stringify({ body: firstAttempt.body, requests: firstAttempt.requests })).toBe(409);
  expect(firstAttempt.body).toEqual(failedReplayResult);
  expect(Object.prototype.hasOwnProperty.call(firstAttempt.body, "objectId")).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(firstAttempt.body, "result")).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(firstAttempt.body, "error")).toBe(false);
  expect(firstAttempt.wwwAuthenticate).toBeNull();
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(firstAttempt.requests.filter((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1")).toHaveLength(1);
  expect(replayState).toMatchObject({ committed: true, createCount: 1, replayCount: 0 });
  expect(replayState.firstRpcInput).toMatchObject({ p_idempotency_key: idempotencyKey });

  const replayAttempt = await invoke();
  expect(replayAttempt.status, JSON.stringify({ body: replayAttempt.body, requests: replayAttempt.requests })).toBe(409);
  expect(replayAttempt.body).toEqual(failedReplayResult);
  expect(Object.prototype.hasOwnProperty.call(replayAttempt.body, "objectId")).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(replayAttempt.body, "result")).toBe(false);
  expect(Object.prototype.hasOwnProperty.call(replayAttempt.body, "error")).toBe(false);
  expect(replayAttempt.wwwAuthenticate).toBeNull();
  expect(replayAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(replayAttempt.requests.filter((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1")).toHaveLength(1);
  expect(replayState).toMatchObject({ committed: true, createCount: 1, replayCount: 1 });
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
});


test("CREATE_OFFER route masks unsupported execution statuses as generic internal failures", async () => {
  for (const unsupportedStatus of ["pending", "running", "completed", ""]) {
    const result = await postCreateOffer("USD", {}, undefined, undefined, unsupportedStatus);

    expect(result.status, unsupportedStatus || "<empty>").toBe(500);
    expect(result.body, unsupportedStatus || "<empty>").toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body)).not.toContain("ACTION_RESULT_INVALID");
    expect(result.wwwAuthenticate).toBeNull();

    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, unsupportedStatus || "<empty>").toHaveLength(1);
  }
});

test("CREATE_OFFER route masks malformed succeeded RPC results as generic internal failures", async () => {
  const malformedResults: Array<{ label: string; result: unknown }> = [
    { label: "null RPC result", result: null },
    { label: "missing executionId", result: { status: "succeeded" } },
    { label: "blank executionId", result: { executionId: "   ", status: "succeeded" } },
    { label: "non-string executionId", result: { executionId: 42, status: "succeeded" } },
    {
      label: "non-string objectId",
      result: { executionId: "execution-1", status: "succeeded", objectId: 42 },
    },
    {
      label: "null result payload",
      result: { executionId: "execution-1", status: "succeeded", result: null },
    },
    {
      label: "array result payload",
      result: { executionId: "execution-1", status: "succeeded", result: [] },
    },
    {
      label: "primitive result payload",
      result: {
        executionId: "execution-1",
        status: "succeeded",
        result: "PRIVATE_MALFORMED_RESULT_SENTINEL",
      },
    },
    {
      label: "array RPC result containing an otherwise valid succeeded object",
      result: [{
        executionId: "10000000-0000-4000-8000-000000000001",
        status: "succeeded",
        objectId: "50000000-0000-4000-8000-000000000001",
        result: { offerId: "70000000-0000-4000-8000-000000000001" },
      }],
    },
    { label: "empty array RPC result", result: [] },
    { label: "string primitive RPC result", result: "PRIVATE_MALFORMED_RESULT_SENTINEL" },
    { label: "numeric primitive RPC result", result: 42 },
    { label: "boolean primitive RPC result", result: false },
  ];

  for (const malformedCase of malformedResults) {
    const result = await postCreateOffer("USD", { __rpcResultOverride: malformedCase.result });

    expect(result.status, malformedCase.label).toBe(500);
    expect(result.body, malformedCase.label).toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body), malformedCase.label).not.toContain("ACTION_RESULT_INVALID");
    expect(JSON.stringify(result.body), malformedCase.label).not.toContain("PRIVATE_MALFORMED_RESULT_SENTINEL");
    expect(result.wwwAuthenticate, malformedCase.label).toBeNull();

    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, malformedCase.label).toHaveLength(1);
    expect(result.requests.map((request) => request.path), malformedCase.label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
      "/rest/v1/rpc/get_action_definition_v1",
      "/rest/v1/rpc/execute_create_offer_v1",
    ]);
    expect(executionCalls[0].body?.p_input).not.toHaveProperty("__rpcResultOverride");
  }
});

test("CREATE_OFFER route masks malformed FAILED RPC results as generic internal failures", async () => {
  const malformedResults: Array<{ label: string; result: unknown }> = [
    { label: "missing executionId", result: { status: "failed" } },
    { label: "blank executionId", result: { executionId: "   ", status: "failed" } },
    { label: "non-string objectId", result: { executionId: "execution-1", status: "failed", objectId: 42 } },
    { label: "null result payload", result: { executionId: "execution-1", status: "failed", result: null } },
  ];

  for (const malformedCase of malformedResults) {
    const result = await postCreateOffer(
      "USD",
      { __rpcResultOverride: malformedCase.result },
      undefined,
      undefined,
      "failed",
    );

    expect(result.status, malformedCase.label).toBe(500);
    expect(result.body, malformedCase.label).toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body), malformedCase.label).not.toContain("ACTION_RESULT_INVALID");
    expect(JSON.stringify(result.body), malformedCase.label).not.toContain("execution-1");
    expect(result.wwwAuthenticate, malformedCase.label).toBeNull();

    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, malformedCase.label).toHaveLength(1);
    expect(result.requests.map((request) => request.path), malformedCase.label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
      "/rest/v1/rpc/get_action_definition_v1",
      "/rest/v1/rpc/execute_create_offer_v1",
    ]);
  }
});

test('CREATE_OFFER route trims whitespace around a supported currency before the RPC', async () => {
  const result = await postCreateOffer(" USD ");

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.body).toMatchObject({ status: "succeeded" });
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body).toMatchObject({ p_currency: "USD" });
});

test("CREATE_OFFER route trims Unicode currency whitespace and preserves numeric-string inputs", async () => {
  const result = await postCreateOffer("\u00A0\uFEFFUSD\u00A0", {
    quantity: "2",
    price: "12.5",
  });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body).toMatchObject({
    p_currency: "USD",
    p_quantity: 2,
    p_price: 12.5,
    p_input: expect.objectContaining({ currency: "USD" }),
  });
});

test("CREATE_OFFER route rejects lowercase currency without calling database RPCs", async () => {
  const result = await postCreateOffer("usd");

  expect(result.status).toBe(400);
  expect(result.body).toMatchObject({ error: "INVALID_CURRENCY" });
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/"))).toBe(false);
});

test("CREATE_OFFER route rejects an unsupported uppercase currency without calling database RPCs", async () => {
  const result = await postCreateOffer("GBP");

  expect(result.status).toBe(400);
  expect(result.body).toMatchObject({ error: "INVALID_CURRENCY" });
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/"))).toBe(false);
});
test("CREATE_OFFER route rejects non-string currency values without calling database RPCs", async () => {
  for (const currency of [null, 123]) {
    const result = await postCreateOffer(currency);

    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: "INVALID_CURRENCY" });
    expect(result.requests.some((request) => request.path.startsWith("/rest/v1/"))).toBe(false);
  }
});

test("CREATE_OFFER route rejects blank or non-string name/demandId before database access", async () => {
  const invalidCases = [
    { label: "blank name", overrides: { name: "   " } },
    { label: "Unicode-whitespace-only name", overrides: { name: "\u00A0\uFEFF\u2003\t\n" } },
    { label: "non-string name", overrides: { name: { value: "offer" } } },
    { label: "blank demandId", overrides: { demandId: "   " } },
    { label: "Unicode-whitespace-only demandId", overrides: { demandId: "\u00A0\uFEFF\u2003\t\n" } },
    { label: "non-string demandId", overrides: { demandId: 42 } },
  ];

  for (const invalidCase of invalidCases) {
    const result = await postCreateOffer("USD", invalidCase.overrides);

    expect(result.status, invalidCase.label).toBe(400);
    expect(result.body, invalidCase.label).toMatchObject({ error: "NAME_AND_DEMAND_REQUIRED" });
    expect(
      result.requests.some((request) => request.path.startsWith("/rest/v1/")),
      invalidCase.label,
    ).toBe(false);
  }
});

test("CREATE_OFFER route trims required name and demand IDs before action execution", async () => {
  const name = "Industrial pump offer";
  const demandId = "50000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {
    // Exercise ECMAScript trim for ASCII, non-breaking-space, and BOM whitespace.
    name: ` \t\u00A0\uFEFF${name}\n `,
    demandId: `\n\uFEFF ${demandId} \u00A0\t`,
  });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);

  const rpcBody = executionCalls[0].body;
  expect(rpcBody?.p_name).toBe(name);
  expect(rpcBody?.p_demand_id).toBe(demandId);
  expect(rpcBody?.p_input).toMatchObject({ name, demandId });

  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
  expect(
    result.requests.every((request) => request.authorization === "Bearer qima-route-test-token"),
  ).toBe(true);
});

test("CREATE_OFFER route trims product-master IDs before action execution", async () => {
  const productMasterId = "60000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {
    // Exercise ECMAScript trim for ASCII, non-breaking-space, and BOM whitespace.
    productMasterId: ` \t\u00A0\uFEFF${productMasterId}\u00A0\n `,
  });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);

  const rpcBody = executionCalls[0].body;
  expect(rpcBody?.p_product_master_id).toBe(productMasterId);
  expect(rpcBody?.p_input).toMatchObject({ productMasterId });

  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
  expect(
    result.requests.every((request) => request.authorization === "Bearer qima-route-test-token"),
  ).toBe(true);
});

test("CREATE_OFFER route rejects missing or non-string product-master IDs before profile lookup", async () => {
  const invalidValues: Array<{ label: string; value: unknown }> = [
    { label: "omitted productMasterId", value: undefined },
    { label: "blank string", value: " \t\n " },
    { label: "JSON null", value: null },
    { label: "number", value: 42 },
    { label: "boolean", value: false },
    { label: "array", value: ["60000000-0000-4000-8000-000000000001"] },
    { label: "object", value: { id: "60000000-0000-4000-8000-000000000001" } },
  ];

  for (const { label, value } of invalidValues) {
    const result = await postCreateOffer("USD", { productMasterId: value });

    expect(result.status, label).toBe(400);
    expect(result.body, label).toEqual({ error: "INVALID_PRODUCT_MASTER_ID" });
    expect(result.requests.map((request) => request.path), label).toEqual(["/auth/v1/user"]);
  }
});

test("CREATE_OFFER route rejects malformed UUID demand and product-master IDs before profile lookup", async () => {
  const invalidCases = [
    { label: "malformed demandId", overrides: { demandId: "not-a-uuid" }, expectedError: "INVALID_DEMAND_ID" },
    { label: "malformed productMasterId", overrides: { productMasterId: "not-a-uuid" }, expectedError: "INVALID_PRODUCT_MASTER_ID" },
    { label: "wrong demand UUID group lengths", overrides: { demandId: "50000000-0000-4000-8000-00000000000" }, expectedError: "INVALID_DEMAND_ID" },
  ];

  for (const { label, overrides, expectedError } of invalidCases) {
    const result = await postCreateOffer("USD", overrides);

    expect(result.status, label).toBe(400);
    expect(result.body, label).toEqual({ error: expectedError });
    expect(result.requests.map((request) => request.path), label).toEqual(["/auth/v1/user"]);
  }
});

test("CREATE_OFFER route lowercases UUID identifiers before constructing the idempotency payload", async () => {
  const demandId = "ABCDEF12-3456-4ABC-8DEF-ABCDEF123456";
  const productMasterId = "FEDCBA98-7654-4FED-9CBA-FEDCBA987654";
  const result = await postCreateOffer("USD", { demandId, productMasterId });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body).toMatchObject({
    p_demand_id: demandId.toLowerCase(),
    p_product_master_id: productMasterId.toLowerCase(),
    p_input: expect.objectContaining({
      demandId: demandId.toLowerCase(),
      productMasterId: productMasterId.toLowerCase(),
    }),
  });
});

test("CREATE_OFFER route replays case-equivalent UUID identifiers with one canonical idempotency payload", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa403-case-equivalent-uuid-replay";
  const correlationId = "qa403-stable-correlation-id";
  const uppercaseDemandId = "ABCDEF12-3456-4ABC-8DEF-ABCDEF123456";
  const uppercaseProductMasterId = "FEDCBA98-7654-4FED-9CBA-FEDCBA987654";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = (demandId: string, productMasterId: string) =>
    postCreateOffer(
      "USD",
      { idempotencyKey, correlationId, demandId, productMasterId },
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      false,
      replayState,
    );

  // First request uses uppercase UUID text; the retry uses the same UUID values in lowercase.
  const firstAttempt = await invoke(uppercaseDemandId, uppercaseProductMasterId);
  const replayAttempt = await invoke(
    uppercaseDemandId.toLowerCase(),
    uppercaseProductMasterId.toLowerCase(),
  );

  expect(firstAttempt.status).toBe(200);
  expect(replayAttempt.status).toBe(200);
  expect(replayAttempt.body).toEqual(firstAttempt.body);
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(replayAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(firstAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_demand_id: uppercaseDemandId.toLowerCase(),
    p_product_master_id: uppercaseProductMasterId.toLowerCase(),
    p_input: expect.objectContaining({
      demandId: uppercaseDemandId.toLowerCase(),
      productMasterId: uppercaseProductMasterId.toLowerCase(),
    }),
  });
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 1,
  });
});

test("CREATE_OFFER route rejects invalid quantity and price before database access", async () => {
  const invalidCases = [
    { label: "zero quantity", overrides: { quantity: 0 }, expectedError: "INVALID_QUANTITY" },
    { label: "omitted quantity", overrides: { quantity: undefined }, expectedError: "INVALID_QUANTITY" },
    { label: "null quantity", overrides: { quantity: null }, expectedError: "INVALID_QUANTITY" },
    { label: "nonnumeric quantity", overrides: { quantity: "not-a-number" }, expectedError: "INVALID_QUANTITY" },
    { label: "boolean quantity", overrides: { quantity: true }, expectedError: "INVALID_QUANTITY" },
    { label: "array quantity", overrides: { quantity: [2] }, expectedError: "INVALID_QUANTITY" },
    { label: "blank quantity", overrides: { quantity: " \t\n " }, expectedError: "INVALID_QUANTITY" },
    { label: "object quantity", overrides: { quantity: { value: 2 } }, expectedError: "INVALID_QUANTITY" },
    { label: "non-finite numeric-string quantity", overrides: { quantity: "Infinity" }, expectedError: "INVALID_QUANTITY" },
    { label: "omitted price", overrides: { price: undefined }, expectedError: "INVALID_PRICE" },
    { label: "null price", overrides: { price: null }, expectedError: "INVALID_PRICE" },
    { label: "negative price", overrides: { price: -1 }, expectedError: "INVALID_PRICE" },
    { label: "overflowing numeric-string price", overrides: { price: "1e309" }, expectedError: "INVALID_PRICE" },
    { label: "blank price", overrides: { price: "   " }, expectedError: "INVALID_PRICE" },
    { label: "boolean price", overrides: { price: true }, expectedError: "INVALID_PRICE" },
    { label: "array price", overrides: { price: [] }, expectedError: "INVALID_PRICE" },
    { label: "object price", overrides: { price: { value: 10 } }, expectedError: "INVALID_PRICE" },
  ];

  for (const invalidCase of invalidCases) {
    const result = await postCreateOffer("USD", invalidCase.overrides);

    expect(result.status, invalidCase.label).toBe(400);
    expect(result.body, invalidCase.label).toMatchObject({ error: invalidCase.expectedError });
    expect(
      result.requests.some((request) => request.path.startsWith("/rest/v1/")),
      invalidCase.label,
    ).toBe(false);
  }
});


test("CREATE_OFFER authenticates before parsing malformed JSON request bodies", async () => {
  const result = await postCreateOffer("USD", {}, '{"name":', undefined, "succeeded", null);

  expect(result.status).toBe(401);
  expect(result.body).toEqual({ error: "UNAUTHENTICATED" });
  expect(result.wwwAuthenticate).toBe('Bearer realm="qimatrade"');
  expect(result.requests).toEqual([]);
});

test("CREATE_OFFER route rejects authenticated malformed JSON before profile and tenant lookups", async () => {
  const result = await postCreateOffer("USD", {}, '{"name":');

  expect(result.status).toBe(400);
  expect(result.body).toEqual({ error: "INVALID_REQUEST_BODY" });
  expect(result.wwwAuthenticate).toBeNull();
  expect(result.requests.map((request) => request.path)).toEqual(["/auth/v1/user"]);
  expect(result.requests[0].authorization).toBe("Bearer qima-route-test-token");
});

test("CREATE_OFFER route rejects a JSON array as an invalid request body", async () => {
  const result = await postCreateOffer("USD", {}, JSON.stringify([{ name: "not an object" }]));

  expect(result.status).toBe(400);
  expect(result.body).toMatchObject({ error: "INVALID_REQUEST_BODY" });
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/"))).toBe(false);
});

test("CREATE_OFFER route rejects JSON primitive values as invalid request bodies", async () => {
  for (const rawBody of ["null", '"plain text"', "42", "true"]) {
    const result = await postCreateOffer("USD", {}, rawBody);

    expect(result.status, rawBody).toBe(400);
    expect(result.body, rawBody).toMatchObject({ error: "INVALID_REQUEST_BODY" });
    expect(
      result.requests.some((request) => request.path.startsWith("/rest/v1/")),
      rawBody,
    ).toBe(false);
  }
});

test("CREATE_OFFER route normalizes every non-object attributes value before the RPC", async () => {
  const nonObjectAttributes: Array<{ label: string; value: unknown }> = [
    { label: "non-empty array", value: ["not", "an object"] },
    { label: "empty array", value: [] },
    { label: "string", value: "plain text" },
    { label: "empty string", value: "" },
    { label: "number", value: 42 },
    { label: "zero", value: 0 },
    { label: "boolean", value: true },
    { label: "false", value: false },
    { label: "JSON null", value: null },
  ];

  for (const { label, value } of nonObjectAttributes) {
    const result = await postCreateOffer("USD", { attributes: value });

    expect(result.status, label).toBe(200);
    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, label).toHaveLength(1);
    expect(
      Object.prototype.hasOwnProperty.call(executionCalls[0].body, "p_attributes"),
      label,
    ).toBe(true);
    expect(executionCalls[0].body?.p_attributes, label).toEqual({});

    const rpcInput = executionCalls[0].body?.p_input as Record<string, unknown> | undefined;
    expect(rpcInput, label).toBeDefined();
    expect(Object.prototype.hasOwnProperty.call(rpcInput, "attributes"), label).toBe(true);
    expect(rpcInput?.attributes, label).toEqual({});
    expect(executionCalls[0].body).toMatchObject({
      p_pricing_model: "fixed",
      p_lifecycle: "draft",
      p_offer_type: "supplier_offer",
    });
    expect(rpcInput).toMatchObject({
      pricingModel: "fixed",
      lifecycle: "draft",
      offerType: "supplier_offer",
    });
  }
});

test("CREATE_OFFER route preserves valid object attributes including nested JSON values", async () => {
  const attributes = {
    category: "industrial",
    rank: 42,
    nested: {
      enabled: true,
      tags: ["a", "b"],
      nullable: null,
    },
  };
  const result = await postCreateOffer("USD", { attributes });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body?.p_attributes).toEqual(attributes);
});

test("CREATE_OFFER route treats omitted attributes and an explicit empty object identically before the RPC", async () => {
  const cases = [
    { label: "omitted attributes", overrides: {} },
    { label: "explicit empty attributes", overrides: { attributes: {} } },
  ];
  const normalizedRpcPayloads: Array<Record<string, unknown>> = [];

  for (const testCase of cases) {
    const result = await postCreateOffer("USD", testCase.overrides);

    expect(result.status, testCase.label).toBe(200);
    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, testCase.label).toHaveLength(1);

    const rpcBody = executionCalls[0].body;
    expect(rpcBody, testCase.label).toBeDefined();
    expect(
      Object.prototype.hasOwnProperty.call(rpcBody, "p_attributes"),
      testCase.label,
    ).toBe(true);
    expect(rpcBody?.p_attributes, testCase.label).toEqual({});

    const rpcInput = rpcBody?.p_input as Record<string, unknown> | undefined;
    expect(rpcInput, testCase.label).toBeDefined();
    expect(
      Object.prototype.hasOwnProperty.call(rpcInput, "attributes"),
      testCase.label,
    ).toBe(true);
    expect(rpcInput?.attributes, testCase.label).toEqual({});
    expect(rpcBody).toMatchObject({
      p_pricing_model: "fixed",
      p_lifecycle: "draft",
      p_offer_type: "supplier_offer",
    });
    expect(rpcInput).toMatchObject({
      pricingModel: "fixed",
      lifecycle: "draft",
      offerType: "supplier_offer",
    });

    // Compare the complete business payload while excluding the per-request idempotency key.
    normalizedRpcPayloads.push({
      p_input: rpcBody?.p_input,
      p_name: rpcBody?.p_name,
      p_demand_id: rpcBody?.p_demand_id,
      p_product_master_id: rpcBody?.p_product_master_id,
      p_provider_actor_id: rpcBody?.p_provider_actor_id,
      p_quantity: rpcBody?.p_quantity,
      p_price: rpcBody?.p_price,
      p_currency: rpcBody?.p_currency,
      p_conditions: rpcBody?.p_conditions,
      p_market: rpcBody?.p_market,
      p_geography: rpcBody?.p_geography,
      p_attributes: rpcBody?.p_attributes,
      p_documentation_status: rpcBody?.p_documentation_status,
      p_lifecycle: rpcBody?.p_lifecycle,
      p_offer_type: rpcBody?.p_offer_type,
      p_pricing_model: rpcBody?.p_pricing_model,
    });
  }

  expect(normalizedRpcPayloads).toHaveLength(2);
  expect(normalizedRpcPayloads[0]).toEqual(normalizedRpcPayloads[1]);
});

test("CREATE_OFFER route preserves optional business fields in both action input and SQL RPC arguments", async () => {
  const optionalFields = [
    {
      inputKey: "conditions",
      rpcKey: "p_conditions",
      value: "FOB Busan; inspection before dispatch",
    },
    {
      inputKey: "market",
      rpcKey: "p_market",
      value: "industrial-equipment",
    },
    {
      inputKey: "geography",
      rpcKey: "p_geography",
      value: "KR-MA",
    },
    {
      inputKey: "documentationStatus",
      rpcKey: "p_documentation_status",
      value: "certificate_pending",
    },
  ] as const;

  const nullValues = Object.fromEntries(
    optionalFields.map(({ inputKey }) => [inputKey, null]),
  );
  const cases = [
    {
      label: "explicit optional values",
      overrides: Object.fromEntries(
        optionalFields.map(({ inputKey, value }) => [inputKey, value]),
      ),
      expected: Object.fromEntries(
        optionalFields.map(({ inputKey, value }) => [inputKey, value]),
      ),
    },
    {
      label: "explicit null optional values",
      overrides: nullValues,
      expected: nullValues,
    },
    {
      label: "omitted optional values",
      overrides: {},
      expected: nullValues,
    },
  ];
  const normalizedNullPayloads: Array<Record<string, unknown>> = [];

  for (const testCase of cases) {
    const result = await postCreateOffer("USD", testCase.overrides);

    expect(result.status, testCase.label).toBe(200);
    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, testCase.label).toHaveLength(1);

    const rpcBody = executionCalls[0].body;
    expect(rpcBody, testCase.label).toBeDefined();
    const rpcInput = rpcBody?.p_input as Record<string, unknown> | undefined;
    expect(rpcInput, testCase.label).toBeDefined();

    for (const { inputKey, rpcKey } of optionalFields) {
      expect(
        Object.prototype.hasOwnProperty.call(rpcInput, inputKey),
        `${testCase.label}: p_input.${inputKey} must be present`,
      ).toBe(true);
      expect(rpcInput?.[inputKey], `${testCase.label}: p_input.${inputKey}`).toBe(
        testCase.expected[inputKey],
      );
      expect(
        Object.prototype.hasOwnProperty.call(rpcBody, rpcKey),
        `${testCase.label}: ${rpcKey} must be present`,
      ).toBe(true);
      expect(rpcBody?.[rpcKey], `${testCase.label}: ${rpcKey}`).toBe(
        testCase.expected[inputKey],
      );
    }

    if (testCase.label !== "explicit optional values") {
      normalizedNullPayloads.push({
        p_input: Object.fromEntries(
          optionalFields.map(({ inputKey }) => [inputKey, rpcInput?.[inputKey]]),
        ),
        rpc_arguments: Object.fromEntries(
          optionalFields.map(({ rpcKey }) => [rpcKey, rpcBody?.[rpcKey]]),
        ),
      });
    }
  }

  expect(normalizedNullPayloads).toHaveLength(2);
  expect(normalizedNullPayloads[0]).toEqual(normalizedNullPayloads[1]);
});


test("CREATE_OFFER route preserves empty optional business strings and keeps them distinct from null", async () => {
  const optionalFields = [
    { inputKey: "conditions", rpcKey: "p_conditions" },
    { inputKey: "market", rpcKey: "p_market" },
    { inputKey: "geography", rpcKey: "p_geography" },
    { inputKey: "documentationStatus", rpcKey: "p_documentation_status" },
  ] as const;
  const emptyValues = Object.fromEntries(optionalFields.map(({ inputKey }) => [inputKey, ""]));
  const nullValues = Object.fromEntries(optionalFields.map(({ inputKey }) => [inputKey, null]));

  const readOptionalPayload = async (
    label: string,
    overrides: Record<string, unknown>,
    expectedValue: string | null,
  ) => {
    const result = await postCreateOffer("USD", overrides);
    expect(result.status, label).toBe(200);

    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, label).toHaveLength(1);

    const rpcBody = executionCalls[0].body;
    expect(rpcBody, label).toBeDefined();
    const rpcInput = rpcBody?.p_input as Record<string, unknown> | undefined;
    expect(rpcInput, label).toBeDefined();

    for (const { inputKey, rpcKey } of optionalFields) {
      expect(
        Object.prototype.hasOwnProperty.call(rpcInput, inputKey),
        `${label}: p_input.${inputKey} must be present`,
      ).toBe(true);
      expect(rpcInput?.[inputKey], `${label}: p_input.${inputKey}`).toBe(expectedValue);
      expect(
        Object.prototype.hasOwnProperty.call(rpcBody, rpcKey),
        `${label}: ${rpcKey} must be present`,
      ).toBe(true);
      expect(rpcBody?.[rpcKey], `${label}: ${rpcKey}`).toBe(expectedValue);
    }

    return {
      p_input: Object.fromEntries(
        optionalFields.map(({ inputKey }) => [inputKey, rpcInput?.[inputKey]]),
      ),
      rpc_arguments: Object.fromEntries(
        optionalFields.map(({ rpcKey }) => [rpcKey, rpcBody?.[rpcKey]]),
      ),
    };
  };

  const emptyPayload = await readOptionalPayload("empty optional strings", emptyValues, "");
  const nullPayload = await readOptionalPayload("null optional strings", nullValues, null);

  expect(emptyPayload).not.toEqual(nullPayload);
});

test("CREATE_OFFER route trims an explicit idempotency key before the RPC", async () => {
  const result = await postCreateOffer("USD", {
    idempotencyKey: "\t\u00A0\uFEFFclient-key-123\u00A0 \n",
  });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body).toMatchObject({ p_idempotency_key: "client-key-123" });
});

test("CREATE_OFFER route generates an idempotency UUID when the supplied key is blank", async () => {
  const result = await postCreateOffer("USD", { idempotencyKey: "\u00A0\uFEFF\t\n" });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body?.p_idempotency_key).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  );
});


test("CREATE_OFFER route ignores non-string idempotency keys and generates UUIDs before the RPC", async () => {
  const invalidKeys: Array<{ label: string; value: unknown }> = [
    { label: "number zero", value: 0 },
    { label: "boolean false", value: false },
    { label: "array", value: [] },
    { label: "object", value: {} },
    { label: "JSON null", value: null },
  ];
  const generatedKeys: string[] = [];
  const uuidV4Pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  for (const { label, value } of invalidKeys) {
    const result = await postCreateOffer("USD", { idempotencyKey: value });

    expect(result.status, label).toBe(200);
    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, label).toHaveLength(1);

    const rpcBody = executionCalls[0].body;
    expect(
      Object.prototype.hasOwnProperty.call(rpcBody, "p_idempotency_key"),
      label,
    ).toBe(true);
    expect(typeof rpcBody?.p_idempotency_key, label).toBe("string");
    expect(rpcBody?.p_idempotency_key, label).toMatch(uuidV4Pattern);
    generatedKeys.push(rpcBody?.p_idempotency_key as string);
  }

  expect(new Set(generatedKeys).size).toBe(invalidKeys.length);
});


test("CREATE_OFFER route generates distinct UUIDs when idempotencyKey is omitted", async () => {
  const uuidV4Pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const generatedKeys: string[] = [];

  for (const requestNumber of [1, 2]) {
    const result = await postCreateOffer("USD", {});

    expect(result.status, `request ${requestNumber}`).toBe(200);
    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, `request ${requestNumber}`).toHaveLength(1);

    const rpcBody = executionCalls[0].body;
    expect(
      Object.prototype.hasOwnProperty.call(rpcBody, "p_idempotency_key"),
      `request ${requestNumber}`,
    ).toBe(true);
    expect(typeof rpcBody?.p_idempotency_key, `request ${requestNumber}`).toBe("string");
    expect(rpcBody?.p_idempotency_key, `request ${requestNumber}`).toMatch(uuidV4Pattern);
    generatedKeys.push(rpcBody?.p_idempotency_key as string);
  }

  expect(new Set(generatedKeys).size).toBe(2);
});

test("CREATE_OFFER route ignores a client-supplied providerActorId and uses the authenticated profile actor", async () => {
  const profileActorId = "30000000-0000-4000-8000-000000000001";
  const spoofedActorId = "90000000-0000-4000-8000-000000000009";
  const result = await postCreateOffer(
    "USD",
    { providerActorId: spoofedActorId },
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    profileActorId,
  );

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.requests.some((request) => request.path === "/rest/v1/profiles")).toBe(true);

  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);

  const rpcBody = executionCalls[0].body;
  expect(Object.prototype.hasOwnProperty.call(rpcBody, "p_provider_actor_id")).toBe(true);
  expect(rpcBody?.p_provider_actor_id).toBe(profileActorId);
  expect(rpcBody?.p_provider_actor_id).not.toBe(spoofedActorId);

  const rpcInput = rpcBody?.p_input as Record<string, unknown> | undefined;
  expect(rpcInput).toBeDefined();
  expect(Object.prototype.hasOwnProperty.call(rpcInput, "providerActorId")).toBe(true);
  expect(rpcInput?.providerActorId).toBe(profileActorId);
  expect(rpcInput?.providerActorId).not.toBe(spoofedActorId);
});

test("CREATE_OFFER route scopes profile and membership lookups to the authenticated Supabase user, ignoring client userId", async () => {
  const authenticatedUserId = "40000000-0000-4000-8000-000000000001";
  const spoofedUserId = "90000000-0000-4000-8000-000000000009";
  const profileActorId = "30000000-0000-4000-8000-000000000001";
  const membershipTenantId = "20000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", { userId: spoofedUserId });

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);

  const authRequest = result.requests.find((request) => request.path === "/auth/v1/user");
  expect(authRequest?.authorization).toBe("Bearer qima-route-test-token");

  const profileRequest = result.requests.find((request) => request.path === "/rest/v1/profiles");
  expect(profileRequest).toBeDefined();
  const profileQuery = new URLSearchParams(profileRequest?.query ?? "");
  expect(profileQuery.get("auth_user_id")).toBe(`eq.${authenticatedUserId}`);
  expect(profileQuery.get("auth_user_id")).not.toBe(`eq.${spoofedUserId}`);

  const membershipRequest = result.requests.find((request) => request.path === "/rest/v1/dt_memberships");
  expect(membershipRequest).toBeDefined();
  const membershipQuery = new URLSearchParams(membershipRequest?.query ?? "");
  expect(membershipQuery.get("user_id")).toBe(`eq.${authenticatedUserId}`);
  expect(membershipQuery.get("user_id")).not.toBe(`eq.${spoofedUserId}`);

  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_provider_actor_id).toBe(profileActorId);
  expect(executionCalls[0].body?.p_tenant_id).toBe(membershipTenantId);

  const rpcInput = executionCalls[0].body?.p_input as Record<string, unknown> | undefined;
  expect(rpcInput).toBeDefined();
  expect(Object.prototype.hasOwnProperty.call(rpcInput, "userId")).toBe(false);
});

test("CREATE_OFFER route fails closed when the profile has no actor_id", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    null,
  );

  expect(result.status).toBe(403);
  expect(result.body).toMatchObject({ error: "PROFILE_ACTOR_NOT_FOUND" });
  expect(result.requests.some((request) => request.path === "/rest/v1/profiles")).toBe(true);
  expect(result.requests.some((request) => request.path === "/rest/v1/dt_memberships")).toBe(false);
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/rpc/"))).toBe(false);
});

test("CREATE_OFFER route rejects malformed or non-string profile actor IDs before tenant lookup", async () => {
  const invalidActorIds: Array<{ label: string; value: unknown }> = [
    { label: "malformed UUID string", value: "not-a-uuid" },
    { label: "non-string JSON value", value: { id: "30000000-0000-4000-8000-000000000001" } },
  ];

  for (const actorId of invalidActorIds) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer qima-route-test-token",
      200,
      200,
      200,
      actorId.value,
    );

    expect(result.status, actorId.label).toBe(403);
    expect(result.body, actorId.label).toEqual({ error: "PROFILE_ACTOR_NOT_FOUND" });
    expect(result.requests.map((request) => request.path), actorId.label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
    ]);
    expect(
      result.requests.some((request) => request.path === "/rest/v1/dt_memberships" || request.path.startsWith("/rest/v1/rpc/")),
      actorId.label,
    ).toBe(false);
  }
});

test("CREATE_OFFER route canonicalizes mixed-case profile actor UUIDs across idempotent retries", async () => {
  const actorId = "3a000000-0000-4000-8000-00000000000f";
  const idempotencyKey = "actor-uuid-case-normalization-replay";
  const retryOrders = [
    {
      label: "uppercase first, lowercase retry",
      firstActorId: actorId.toUpperCase(),
      retryActorId: actorId,
    },
    {
      label: "lowercase first, uppercase retry",
      firstActorId: actorId,
      retryActorId: actorId.toUpperCase(),
    },
  ];

  for (const fixture of retryOrders) {
    const replayState: CreateOfferReplayState = {
      committed: false,
      result: null,
      createCount: 0,
      replayCount: 0,
      firstRpcInput: null,
      replayRpcInput: null,
    };
    const invoke = (profileActorId: string) =>
      postCreateOffer(
        "USD",
        { idempotencyKey },
        undefined,
        undefined,
        "succeeded",
        "Bearer qima-route-test-token",
        200,
        200,
        200,
        profileActorId,
        false,
        200,
        200,
        undefined,
        undefined,
        undefined,
        null,
        null,
        null,
        null,
        false,
        false,
        replayState,
      );

    const firstAttempt = await invoke(fixture.firstActorId);
    expect(firstAttempt.status, fixture.label).toBe(200);
    const firstExecutionCall = firstAttempt.requests.find(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(firstExecutionCall, fixture.label).toBeDefined();
    expect(firstExecutionCall?.body?.p_provider_actor_id, fixture.label).toBe(actorId);
    const firstRpcInput = firstExecutionCall?.body?.p_input as Record<string, unknown> | undefined;
    expect(firstRpcInput?.providerActorId, fixture.label).toBe(actorId);

    const retryAttempt = await invoke(fixture.retryActorId);
    expect(retryAttempt.status, fixture.label).toBe(200);
    expect(retryAttempt.body, fixture.label).toEqual(firstAttempt.body);
    const retryExecutionCall = retryAttempt.requests.find(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(retryExecutionCall, fixture.label).toBeDefined();
    expect(retryExecutionCall?.body?.p_provider_actor_id, fixture.label).toBe(actorId);
    const retryRpcInput = retryExecutionCall?.body?.p_input as Record<string, unknown> | undefined;
    expect(retryRpcInput?.providerActorId, fixture.label).toBe(actorId);

    expect(replayState, fixture.label).toMatchObject({
      committed: true,
      createCount: 1,
      replayCount: 1,
    });
    expect(replayState.replayRpcInput, fixture.label).toEqual(replayState.firstRpcInput);
  }
});

test("CREATE_OFFER route returns a generic server error for profile lookup failures and stops before tenant or RPC access", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    500,
  );

  expect(result.status).toBe(500);
  expect(result.body).toEqual({ error: "PROFILE_LOOKUP_FAILED" });
  expect(JSON.stringify(result.body)).not.toMatch(/PROFILE_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Profile lookup failed/i);
  expect(result.wwwAuthenticate).toBeNull();
  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
  ]);
  expect(result.requests.every((request) => request.authorization === "Bearer qima-route-test-token")).toBe(true);
});

test("CREATE_OFFER route fails closed when the profile row is absent", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    null,
    true,
  );

  expect(result.status).toBe(403);
  expect(result.body).toMatchObject({ error: "PROFILE_ACTOR_NOT_FOUND" });
  expect(result.requests.some((request) => request.path === "/rest/v1/profiles")).toBe(true);
  expect(result.requests.some((request) => request.path === "/rest/v1/dt_memberships")).toBe(false);
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/rpc/"))).toBe(false);
});

test("CREATE_OFFER route rejects missing tenant membership before calling RPC", async () => {
  const result = await postCreateOffer("USD", {}, undefined, []);

  expect(result.status).toBe(403);
  expect(result.body).toMatchObject({ error: "TENANT_MEMBERSHIP_REQUIRED" });
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/rpc/"))).toBe(false);
});

test("CREATE_OFFER route rejects membership rows without a non-empty tenant ID", async () => {
  const invalidMembershipSets = [
    { label: "null-only", rows: [{ tenant_id: null }] },
    { label: "blank-only", rows: [{ tenant_id: "" }] },
    { label: "whitespace-only", rows: [{ tenant_id: "   " }] },
    { label: "numeric-only", rows: [{ tenant_id: 42 }] },
    { label: "boolean-only", rows: [{ tenant_id: false }] },
    { label: "object-only", rows: [{ tenant_id: { id: "20000000-0000-4000-8000-000000000001" } }] },
    { label: "array-only", rows: [{ tenant_id: ["20000000-0000-4000-8000-000000000001"] }] },
    { label: "missing-tenant-id-only", rows: [{}] },
    {
      label: "mixed-invalid-values",
      rows: [
        { tenant_id: null },
        { tenant_id: "" },
        { tenant_id: "   " },
        { tenant_id: 42 },
        { tenant_id: false },
        { tenant_id: { id: "20000000-0000-4000-8000-000000000001" } },
      ],
    },
  ];

  for (const { label, rows } of invalidMembershipSets) {
    const result = await postCreateOffer("USD", {}, undefined, rows);

    expect(result.status, label).toBe(403);
    expect(result.body, label).toEqual({ error: "TENANT_MEMBERSHIP_REQUIRED" });
    expect(result.requests.map((request) => request.path), label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
    ]);
    expect(
      result.requests.some((request) => request.path.startsWith("/rest/v1/rpc/")),
      label,
    ).toBe(false);
  }
});

test("CREATE_OFFER route returns a generic server error for tenant membership lookup failures and stops before RPC access", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    500,
  );

  expect(result.status).toBe(500);
  expect(result.body).toEqual({ error: "TENANT_MEMBERSHIP_LOOKUP_FAILED" });
  expect(JSON.stringify(result.body)).not.toMatch(/MEMBERSHIP_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Membership lookup failed/i);
  expect(result.wwwAuthenticate).toBeNull();
  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
  ]);
  expect(result.requests.every((request) => request.authorization === "Bearer qima-route-test-token")).toBe(true);
});

test("CREATE_OFFER route requires explicit tenant selection regardless of membership order", async () => {
  const firstTenantId = "20000000-0000-4000-8000-000000000001";
  const secondTenantId = "20000000-0000-4000-8000-000000000002";
  const membershipOrders = [
    {
      label: "first tenant listed first",
      memberships: [{ tenant_id: firstTenantId }, { tenant_id: secondTenantId }],
    },
    {
      label: "second tenant listed first",
      memberships: [{ tenant_id: secondTenantId }, { tenant_id: firstTenantId }],
    },
  ];

  for (const { label, memberships } of membershipOrders) {
    const result = await postCreateOffer(
      "USD",
      { tenantId: firstTenantId },
      undefined,
      memberships,
    );

    expect(result.status, label).toBe(409);
    expect(result.body, label).toEqual({
      error: "TENANT_SELECTION_REQUIRED",
      message: "Select an active tenant before creating an offer.",
    });
    expect(result.wwwAuthenticate, label).toBeNull();
    expect(result.requests.map((request) => request.path), label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
    ]);
    expect(
      result.requests.every((request) => request.authorization === "Bearer qima-route-test-token"),
      label,
    ).toBe(true);
    expect(
      result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
      label,
    ).toBe(false);
  }
});

test("CREATE_OFFER route ignores a client-supplied tenantId when exactly one membership exists", async () => {
  const membershipTenantId = "20000000-0000-4000-8000-000000000001";
  const spoofedTenantId = "90000000-0000-4000-8000-000000000009";
  const result = await postCreateOffer(
    "USD",
    { tenantId: spoofedTenantId },
    undefined,
    [{ tenant_id: membershipTenantId }],
  );

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(membershipTenantId);
  expect(executionCalls[0].body?.p_tenant_id).not.toBe(spoofedTenantId);

  const rpcInput = executionCalls[0].body?.p_input as Record<string, unknown> | undefined;
  expect(rpcInput).toBeDefined();
  expect(Object.prototype.hasOwnProperty.call(rpcInput, "tenantId")).toBe(false);
});


test("CREATE_OFFER route trims membership tenant IDs before deduplicating the same tenant", async () => {
  const tenantId = "20000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: tenantId },
    { tenant_id: ` ${tenantId} ` },
    { tenant_id: `\t${tenantId}\n` },
    { tenant_id: `\u00A0\uFEFF${tenantId}\u00A0` },
  ]);

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.body).toMatchObject({ status: "succeeded" });
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route deduplicates membership tenant UUIDs case-insensitively", async () => {
  const tenantId = "ab000000-0000-4000-8000-00000000000f";
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: tenantId.toUpperCase() },
    { tenant_id: tenantId },
    { tenant_id: ` ${tenantId.toUpperCase()} ` },
  ]);

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.body).toMatchObject({ status: "succeeded" });
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route ignores null membership rows when one valid tenant remains", async () => {
  const tenantId = "20000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: null },
    { tenant_id: tenantId },
    { tenant_id: null },
  ]);

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCall = result.requests.find(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCall?.body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route ignores whitespace-only membership rows when one valid tenant remains", async () => {
  const tenantId = "20000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: "   " },
    { tenant_id: tenantId },
    { tenant_id: "\t" },
  ]);

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route ignores malformed and non-string membership tenant IDs when one valid tenant remains", async () => {
  const tenantId = "20000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: "not-a-uuid" },
    { tenant_id: "  not-a-uuid  " },
    { tenant_id: 42 },
    { tenant_id: false },
    { tenant_id: { id: tenantId } },
    { tenant_id: [tenantId] },
    { tenant_id: tenantId },
    {},
  ]);

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route rejects non-array membership payloads and skips malformed membership rows", async () => {
  const tenantId = "20000000-0000-4000-8000-000000000001";
  const expectedLookupPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
  ];

  const malformedPayload = await postCreateOffer("USD", {}, undefined, {
    length: 1,
    0: { tenant_id: tenantId },
  });
  expect(malformedPayload.status).toBe(403);
  expect(malformedPayload.body).toEqual({ error: "TENANT_MEMBERSHIP_REQUIRED" });
  expect(malformedPayload.requests.map((request) => request.path)).toEqual(expectedLookupPaths);
  expect(malformedPayload.requests.some((request) => request.path.startsWith("/rest/v1/rpc/"))).toBe(false);

  const mixedRows = await postCreateOffer("USD", {}, undefined, [
    null,
    "malformed-membership-row",
    42,
    { tenant_id: { id: tenantId } },
    { tenant_id: tenantId },
  ]);
  expect(mixedRows.status, JSON.stringify({ body: mixedRows.body, requests: mixedRows.requests })).toBe(200);
  expect(mixedRows.body).toMatchObject({ status: "succeeded" });
  expect(mixedRows.requests.map((request) => request.path)).toEqual([
    ...expectedLookupPaths,
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
  const executionCalls = mixedRows.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].body?.p_tenant_id).toBe(tenantId);
});

test("CREATE_OFFER route rejects malformed tenant UUIDs before action execution", async () => {
  const result = await postCreateOffer("USD", {}, undefined, [
    { tenant_id: "not-a-uuid" },
    { tenant_id: "   " },
  ]);

  expect(result.status).toBe(403);
  expect(result.body).toEqual({ error: "TENANT_MEMBERSHIP_REQUIRED" });
  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
  ]);
  expect(result.requests.some((request) =>
    request.path === "/rest/v1/rpc/get_action_definition_v1" ||
    request.path === "/rest/v1/rpc/execute_create_offer_v1",
  )).toBe(false);
});


test("CREATE_OFFER route returns a generic error when the execution RPC fails", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    500,
  );

  expect(result.status).toBe(500);
  expect(result.body).toEqual({ error: "ACTION_FAILED" });
  expect(JSON.stringify(result.body)).not.toContain("CREATE_OFFER RPC unavailable");
  expect(
    result.requests.some((request) => request.path === "/rest/v1/rpc/get_action_definition_v1"),
  ).toBe(true);
  expect(
    result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
  ).toBe(true);
});

test("CREATE_OFFER route returns a generic error when action definition lookup fails", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    200,
    500,
  );

  expect(result.status).toBe(500);
  expect(result.body).toEqual({ error: "ACTION_FAILED" });
  expect(JSON.stringify(result.body)).not.toContain("Action definition lookup unavailable");
  expect(
    result.requests.some((request) => request.path === "/rest/v1/rpc/get_action_definition_v1"),
  ).toBe(true);
  expect(
    result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
  ).toBe(false);
});




test("CREATE_OFFER route preserves an exact allowlisted business error code from the execution RPC", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    400,
    200,
    undefined,
    "INVALID_PRICE",
  );

  expect(result.status).toBe(400);
  expect(result.body).toEqual({ error: "INVALID_PRICE" });
  expect(
    result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
  ).toBe(true);
});

test("CREATE_OFFER route rejects allowlisted codes when RPC messages include diagnostic text", async () => {
  const messages = [
    "INVALID_PRICE: database constraint failed",
    "INVALID_PRICE database constraint failed",
    "database constraint failed: INVALID_PRICE",
  ];

  for (const message of messages) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer qima-route-test-token",
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      400,
      200,
      undefined,
      message,
    );

    expect(result.status, message).toBe(500);
    expect(result.body, message).toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body), message).not.toContain("database constraint failed");
    expect(
      result.requests.some((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
      message,
    ).toBe(true);
  }
});

test("CREATE_OFFER route rejects malformed, mismatched, or unpublished action definitions before execution", async () => {
  const invalidDefinitions: Array<{ label: string; definition: unknown }> = [
    { label: "missing definition", definition: null },
    {
      label: "draft definition",
      definition: { action_key: "CREATE_OFFER", version: 1, status: "draft" },
    },
    {
      label: "retired definition",
      definition: { action_key: "CREATE_OFFER", version: 1, status: "retired" },
    },
    {
      label: "wrong action key",
      definition: { action_key: "PUBLISH_PRODUCT_REQUEST", version: 1, status: "published" },
    },
    {
      label: "wrong action version",
      definition: { action_key: "CREATE_OFFER", version: 2, status: "published" },
    },
    {
      label: "non-numeric action version",
      definition: { action_key: "CREATE_OFFER", version: "1", status: "published" },
    },
    {
      label: "missing action key",
      definition: { version: 1, status: "published" },
    },
    {
      label: "missing action version",
      definition: { action_key: "CREATE_OFFER", status: "published" },
    },
    {
      label: "missing publication status",
      definition: { action_key: "CREATE_OFFER", version: 1 },
    },
    {
      label: "unsupported publication status",
      definition: { action_key: "CREATE_OFFER", version: 1, status: "published_v2" },
    },
    { label: "empty RPC row set", definition: [] },
    { label: "PostgREST row array with null first row", definition: [null] },
    {
      label: "PostgREST row array with wrong action key in first row",
      definition: [{ action_key: "PUBLISH_PRODUCT_REQUEST", version: 1, status: "published" }],
    },
    {
      label: "PostgREST row array does not skip a null first row for a later published row",
      definition: [
        null,
        { action_key: "CREATE_OFFER", version: 1, status: "published" },
      ],
    },
    {
      label: "PostgREST row array does not skip a mismatched first row for a later published row",
      definition: [
        { action_key: "PUBLISH_PRODUCT_REQUEST", version: 1, status: "published" },
        { action_key: "CREATE_OFFER", version: 1, status: "published" },
      ],
    },
    { label: "malformed primitive definition", definition: "not-an-action-definition" },
  ];

  const expectedRequestPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
  ];

  for (const invalidCase of invalidDefinitions) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer qima-route-test-token",
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      200,
      200,
      invalidCase.definition,
    );

    expect(result.status, invalidCase.label).toBe(400);
    expect(result.body, invalidCase.label).toEqual({ error: "ACTION_NOT_PUBLISHED" });
    expect(result.wwwAuthenticate, invalidCase.label).toBeNull();
    expect(result.requests.map((request) => request.path), invalidCase.label).toEqual(
      expectedRequestPaths,
    );

    const definitionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/get_action_definition_v1",
    );
    expect(definitionCalls, invalidCase.label).toHaveLength(1);
    expect(definitionCalls[0].authorization, invalidCase.label).toBe("Bearer qima-route-test-token");
    expect(definitionCalls[0].body, invalidCase.label).toEqual({
      p_action_key: "CREATE_OFFER",
      p_version: 1,
    });

    const executionCalls = result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    );
    expect(executionCalls, invalidCase.label).toHaveLength(0);
    expect(JSON.stringify(result.body), invalidCase.label).not.toMatch(
      /PRIVATE_SENTINEL|XX000|TypeError|descriptor trap/i,
    );
  }
});

test("CREATE_OFFER route accepts a published action definition returned as a PostgREST row array", async () => {
  const demandId = "50000000-0000-4000-8000-000000000001";
  const offerId = "70000000-0000-4000-8000-000000000001";
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    200,
    200,
    [{ action_key: "CREATE_OFFER", version: 1, status: "published" }],
  );

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);
  expect(result.body).toEqual({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: demandId,
    result: { offerId },
  });
  expect(result.wwwAuthenticate).toBeNull();

  expect(result.requests.map((request) => request.path)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);

  const definitionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/get_action_definition_v1",
  );
  expect(definitionCalls).toHaveLength(1);
  expect(definitionCalls[0].authorization).toBe("Bearer qima-route-test-token");
  expect(definitionCalls[0].body).toEqual({
    p_action_key: "CREATE_OFFER",
    p_version: 1,
  });

  const executionCalls = result.requests.filter(
    (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(executionCalls).toHaveLength(1);
  expect(executionCalls[0].authorization).toBe("Bearer qima-route-test-token");
  expect(executionCalls[0].body?.p_demand_id).toBe(demandId);
});

test("CREATE_OFFER route normalizes a mixed-case Bearer header and forwards the same authenticated token to both RPCs", async () => {
  const accessToken = "qima-route-test-token";
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "bEaReR    qima-route-test-token",
  );

  expect(result.status, JSON.stringify({ body: result.body, requests: result.requests })).toBe(200);

  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];

  for (const path of expectedPaths) {
    const matchingRequests = result.requests.filter((request) => request.path === path);
    expect(matchingRequests, path).toHaveLength(1);
    expect(matchingRequests[0].authorization, path).toBe(`Bearer ${accessToken}`);
  }

  const rpcRequests = result.requests.filter((request) =>
    request.path === "/rest/v1/rpc/get_action_definition_v1" ||
    request.path === "/rest/v1/rpc/execute_create_offer_v1",
  );
  expect(rpcRequests).toHaveLength(2);
  expect(rpcRequests.every((request) => request.authorization === `Bearer ${accessToken}`)).toBe(true);
});


test("CREATE_OFFER route exposes exact SQL domain errors and masks internal handler-dispatch failures", async () => {
  const sqlDomainErrorCodes = [
    "UNAUTHENTICATED",
    "TENANT_REQUIRED",
    "IDEMPOTENCY_KEY_REQUIRED",
    "ACTION_INPUT_REQUIRED",
    "TENANT_ACCESS_DENIED",
    "PROFILE_ACTOR_NOT_FOUND",
    "INVALID_PROVIDER_ACTOR",
    "INVALID_QUANTITY",
    "INVALID_PRICE",
    "INVALID_CURRENCY",
    "PRODUCT_MASTER_NOT_FOUND",
    "DEMAND_NOT_FOUND",
    "ACTION_NOT_PUBLISHED",
    "IDEMPOTENCY_KEY_REUSE",
    "ACTION_ALREADY_RUNNING",
  ];

  for (const code of sqlDomainErrorCodes) {
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      "Bearer qima-route-test-token",
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      400,
      200,
      undefined,
      code,
    );

    expect(result.status, code).toBe(400);
    expect(result.body, code).toEqual({ error: code });
  }

  // The action engine's missing-handler code is a runtime configuration failure,
  // not a caller-correctable domain error. Simulate the same exact error text
  // at the definition boundary to exercise the route's exception mapper.
  const dispatchFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    200,
    500,
    undefined,
    "CREATE_OFFER RPC unavailable",
    "ACTION_HANDLER_NOT_FOUND",
  );

  expect(dispatchFailure.status).toBe(500);
  expect(dispatchFailure.body).toEqual({ error: "ACTION_FAILED" });
  expect(JSON.stringify(dispatchFailure.body)).not.toContain("ACTION_HANDLER_NOT_FOUND");
});


test("CREATE_OFFER public error allowlist stays aligned with SQL and action-engine contracts", () => {
  const routeSource = readFileSync("app/api/actions/create-offer/route.ts", "utf8");
  const engineSource = readFileSync("lib/actions/engine.ts", "utf8");
  const migrationSource = readFileSync(
    "supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql",
    "utf8",
  );
  const lowLevelFixtureSource = readFileSync(
    "tests/sql/fixtures/create-offer-schema.sql",
    "utf8",
  );

  const allowlistMatch = routeSource.match(
    /const publicCreateOfferErrorCodes = new Set\(\[([\s\S]*?)\]\);/,
  );
  if (!allowlistMatch) throw new Error("CREATE_OFFER public error allowlist declaration was not found");

  const publicCodes = [...allowlistMatch[1].matchAll(/"([A-Z][A-Z0-9_]+)"/g)]
    .map((match) => match[1])
    .sort();
  const extractSqlCodes = (source: string) =>
    [...new Set([...source.matchAll(/RAISE\s+EXCEPTION\s+'([A-Z][A-Z0-9_]+)'/gi)].map((match) => match[1]))]
      .sort();

  const migrationCodes = extractSqlCodes(migrationSource);
  const fixtureCodes = extractSqlCodes(lowLevelFixtureSource);
  const engineCodes = [...engineSource.matchAll(/throw new Error\("([A-Z][A-Z0-9_]+)"\)/g)]
    .map((match) => match[1]);

  expect(new Set(publicCodes).size).toBe(publicCodes.length);
  expect(migrationCodes.length).toBeGreaterThan(0);
  expect(publicCodes).toEqual(migrationCodes);
  expect(fixtureCodes.length).toBeGreaterThan(0);
  expect(fixtureCodes.every((code) => migrationCodes.includes(code))).toBe(true);

  expect(engineCodes).toContain("ACTION_NOT_PUBLISHED");
  expect(engineCodes).toContain("ACTION_HANDLER_NOT_FOUND");
  expect(publicCodes).toContain("ACTION_NOT_PUBLISHED");
  expect(publicCodes).not.toContain("ACTION_HANDLER_NOT_FOUND");
});


test("CREATE_OFFER route authenticates before rejecting semantically invalid input without profile or tenant access", async () => {
  const invalidCases = [
    {
      label: "blank offer name",
      currency: "USD",
      overrides: { name: " " },
      expectedError: "NAME_AND_DEMAND_REQUIRED",
    },
    {
      label: "zero quantity",
      currency: "USD",
      overrides: { quantity: 0 },
      expectedError: "INVALID_QUANTITY",
    },
    {
      label: "negative price",
      currency: "USD",
      overrides: { price: -1 },
      expectedError: "INVALID_PRICE",
    },
    {
      label: "unsupported currency",
      currency: "GBP",
      overrides: {},
      expectedError: "INVALID_CURRENCY",
    },
  ];

  for (const invalidCase of invalidCases) {
    const result = await postCreateOffer(invalidCase.currency, invalidCase.overrides);

    expect(result.status, invalidCase.label).toBe(400);
    expect(result.body, invalidCase.label).toEqual({ error: invalidCase.expectedError });
    expect(
      result.requests.map((request) => request.path),
      invalidCase.label,
    ).toEqual(["/auth/v1/user"]);
    expect(result.requests[0].authorization, invalidCase.label).toBe(
      "Bearer qima-route-test-token",
    );
  }
});

test("CREATE_OFFER route masks Auth transport failures and stops before profile or tenant access", async () => {
  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    "Bearer qima-route-test-token",
    "network-error",
  );

  expect(result.status).toBe(503);
  expect(result.body).toEqual({ error: "AUTH_SERVICE_UNAVAILABLE" });
  expect(result.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(result.body)).not.toContain("ECONNRESET");
  expect(result.requests.length).toBeGreaterThan(0);
  expect(result.requests.every((request) => request.path === "/auth/v1/user")).toBe(true);
  expect(
    result.requests.every((request) => request.authorization === "Bearer qima-route-test-token"),
  ).toBe(true);
  expect(result.requests.some((request) => request.path === "/rest/v1/profiles")).toBe(false);
  expect(result.requests.some((request) => request.path === "/rest/v1/dt_memberships")).toBe(false);
  expect(result.requests.some((request) => request.path.startsWith("/rest/v1/rpc/"))).toBe(false);
});

test("CREATE_OFFER route preserves non-disclosing profile and membership errors across upstream HTTP statuses", async () => {
  const upstreamStatuses = [401, 403, 500];
  const bearer = "Bearer qima-route-test-token";

  for (const upstreamStatus of upstreamStatuses) {
    const profileFailure = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      upstreamStatus,
    );

    expect(profileFailure.status, `profile upstream HTTP ${upstreamStatus}`).toBe(500);
    expect(profileFailure.body, `profile upstream HTTP ${upstreamStatus}`).toEqual({
      error: "PROFILE_LOOKUP_FAILED",
    });
    expect(JSON.stringify(profileFailure.body)).not.toMatch(
      /PROFILE_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Profile lookup failed/i,
    );
    expect(profileFailure.wwwAuthenticate).toBeNull();
    expect(profileFailure.requests.map((request) => request.path)).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
    ]);
    expect(profileFailure.requests.every((request) => request.authorization === bearer)).toBe(true);

    const membershipFailure = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      upstreamStatus,
      200,
    );

    expect(membershipFailure.status, `membership upstream HTTP ${upstreamStatus}`).toBe(500);
    expect(membershipFailure.body, `membership upstream HTTP ${upstreamStatus}`).toEqual({
      error: "TENANT_MEMBERSHIP_LOOKUP_FAILED",
    });
    expect(JSON.stringify(membershipFailure.body)).not.toMatch(
      /MEMBERSHIP_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Membership lookup failed/i,
    );
    expect(membershipFailure.wwwAuthenticate).toBeNull();
    expect(membershipFailure.requests.map((request) => request.path)).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
    ]);
    expect(membershipFailure.requests.every((request) => request.authorization === bearer)).toBe(true);
  }
});
test("CREATE_OFFER route treats retried upstream HTTP 503 profile and membership reads as generic server errors", async () => {
  const bearer = "Bearer qima-route-test-token";

  const profileFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    503,
  );

  expect(profileFailure.status).toBe(500);
  expect(profileFailure.body).toEqual({ error: "PROFILE_LOOKUP_FAILED" });
  expect(JSON.stringify(profileFailure.body)).not.toMatch(
    /PROFILE_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Profile lookup failed/i,
  );
  const profilePaths = profileFailure.requests.map((request) => request.path);
  expect(profilePaths[0]).toBe("/auth/v1/user");
  expect(profilePaths.slice(1).length).toBeGreaterThan(0);
  expect(profilePaths.slice(1).every((path) => path === "/rest/v1/profiles")).toBe(true);
  expect(profilePaths).not.toContain("/rest/v1/dt_memberships");
  expect(profilePaths.some((path) => path.startsWith("/rest/v1/rpc/"))).toBe(false);
  expect(profileFailure.requests.every((request) => request.authorization === bearer)).toBe(true);

  const membershipFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    503,
    200,
  );

  expect(membershipFailure.status).toBe(500);
  expect(membershipFailure.body).toEqual({ error: "TENANT_MEMBERSHIP_LOOKUP_FAILED" });
  expect(JSON.stringify(membershipFailure.body)).not.toMatch(
    /MEMBERSHIP_(?:LOOKUP|DETAILS|HINT)_PRIVATE_SENTINEL|XX000|Membership lookup failed/i,
  );
  const membershipPaths = membershipFailure.requests.map((request) => request.path);
  expect(membershipPaths.slice(0, 2)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
  ]);
  expect(membershipPaths.slice(2).length).toBeGreaterThan(0);
  expect(membershipPaths.slice(2).every((path) => path === "/rest/v1/dt_memberships")).toBe(true);
  expect(membershipPaths.some((path) => path.startsWith("/rest/v1/rpc/"))).toBe(false);
  expect(membershipFailure.requests.every((request) => request.authorization === bearer)).toBe(true);
});

test("CREATE_OFFER route normalizes profile and membership transport failures to generic lookup errors", async () => {
  const bearer = "Bearer qima-route-test-token";

  const profileFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    "network-error",
  );

  expect(profileFailure.status).toBe(500);
  expect(profileFailure.body).toEqual({ error: "PROFILE_LOOKUP_FAILED" });
  expect(JSON.stringify(profileFailure.body)).not.toContain("PROFILE_LOOKUP_TRANSPORT_PRIVATE_SENTINEL");
  const profilePaths = profileFailure.requests.map((request) => request.path);
  expect(profilePaths[0]).toBe("/auth/v1/user");
  expect(profilePaths.slice(1).length).toBeGreaterThan(0);
  expect(profilePaths.slice(1).every((path) => path === "/rest/v1/profiles")).toBe(true);
  expect(profilePaths).not.toContain("/rest/v1/dt_memberships");
  expect(profilePaths.some((path) => path.startsWith("/rest/v1/rpc/"))).toBe(false);
  expect(profileFailure.requests.every((request) => request.authorization === bearer)).toBe(true);

  const membershipFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    "network-error",
  );

  expect(membershipFailure.status).toBe(500);
  expect(membershipFailure.body).toEqual({ error: "TENANT_MEMBERSHIP_LOOKUP_FAILED" });
  expect(JSON.stringify(membershipFailure.body)).not.toContain("MEMBERSHIP_LOOKUP_TRANSPORT_PRIVATE_SENTINEL");
  const membershipPaths = membershipFailure.requests.map((request) => request.path);
  expect(membershipPaths.slice(0, 2)).toEqual([
    "/auth/v1/user",
    "/rest/v1/profiles",
  ]);
  expect(membershipPaths.slice(2).length).toBeGreaterThan(0);
  expect(membershipPaths.slice(2).every((path) => path === "/rest/v1/dt_memberships")).toBe(true);
  expect(membershipPaths.some((path) => path.startsWith("/rest/v1/rpc/"))).toBe(false);
  expect(membershipFailure.requests.every((request) => request.authorization === bearer)).toBe(true);
});

test("CREATE_OFFER route masks action-definition RPC errors across upstream HTTP statuses", async () => {
  const bearer = "Bearer qima-route-test-token";

  for (const upstreamStatus of [400, 401, 403, 500]) {
    const label = "definition RPC HTTP " + upstreamStatus;
    const sentinel = "GET_ACTION_DEFINITION_PRIVATE_SENTINEL_" + upstreamStatus;
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      200,
      upstreamStatus,
      undefined,
      undefined,
      sentinel,
    );

    expect(result.status, label).toBe(500);
    expect(result.body, label).toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body), label).not.toContain(sentinel);
    expect(result.wwwAuthenticate, label).toBeNull();
    expect(result.requests.map((request) => request.path), label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
      "/rest/v1/rpc/get_action_definition_v1",
    ]);
    expect(
      result.requests.every((request) => request.authorization === bearer),
      label,
    ).toBe(true);
  }
});

test("CREATE_OFFER route never maps action-definition RPC errors through the execution-domain allowlist", async () => {
  const bearer = "Bearer qima-route-test-token";
  const definitionPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
  ];

  const definitionFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    200,
    400,
    undefined,
    "CREATE_OFFER RPC unavailable",
    "IDEMPOTENCY_KEY_REUSE",
    null,
    null,
    "DEFINITION_DETAILS_PRIVATE_SENTINEL",
    "DEFINITION_HINT_PRIVATE_SENTINEL",
  );

  expect(definitionFailure.status).toBe(500);
  expect(definitionFailure.body).toEqual({ error: "ACTION_FAILED" });
  expect(definitionFailure.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(definitionFailure.body)).not.toMatch(
    /IDEMPOTENCY_KEY_REUSE|DEFINITION_(?:DETAILS|HINT)_PRIVATE_SENTINEL|XX000/i,
  );
  expect(definitionFailure.requests.map((request) => request.path)).toEqual(definitionPaths);
  expect(definitionFailure.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(
    definitionFailure.requests.filter(
      (request) => request.path === "/rest/v1/rpc/get_action_definition_v1",
    ),
  ).toHaveLength(1);
  expect(
    definitionFailure.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(0);

  // The same exact SQL domain code remains public when it originates from execution.
  const executionConflict = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    400,
    200,
    undefined,
    "IDEMPOTENCY_KEY_REUSE",
    "Action definition lookup unavailable",
    "EXECUTION_DETAILS_PRIVATE_SENTINEL",
    "EXECUTION_HINT_PRIVATE_SENTINEL",
  );

  expect(executionConflict.status).toBe(400);
  expect(executionConflict.body).toEqual({ error: "IDEMPOTENCY_KEY_REUSE" });
  expect(executionConflict.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(executionConflict.body)).not.toMatch(
    /EXECUTION_(?:DETAILS|HINT)_PRIVATE_SENTINEL|XX000/i,
  );
  expect(executionConflict.requests.map((request) => request.path)).toEqual([
    ...definitionPaths,
    "/rest/v1/rpc/execute_create_offer_v1",
  ]);
  expect(executionConflict.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(
    executionConflict.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(1);
});

test("CREATE_OFFER route masks action-definition RPC transport rejections and never calls execution RPC", async () => {
  const bearer = "Bearer qima-route-test-token";
  const definitionPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
  ];

  const result = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    200,
    200,
    undefined,
    "CREATE_OFFER RPC unavailable",
    "Action definition lookup unavailable",
    null,
    null,
    null,
    null,
    true,
  );

  expect(result.status).toBe(500);
  expect(result.body).toEqual({ error: "ACTION_FAILED" });
  expect(result.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(result.body)).not.toMatch(
    /ECONNRESET|GET_ACTION_DEFINITION_TRANSPORT_PRIVATE_SENTINEL|ACTION_DEFINITION_LOOKUP_FAILED/i,
  );
  expect(result.requests.map((request) => request.path)).toEqual(definitionPaths);
  expect(result.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(
    result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/get_action_definition_v1",
    ),
  ).toHaveLength(1);
  expect(
    result.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(0);
});



test("CREATE_OFFER route does not retry a lost post-commit response and a same-key retry replays the committed result", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa304-lost-response-after-commit";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = (loseResponse: boolean) =>
    postCreateOffer(
      "USD",
      {
        idempotencyKey,
        conditions: "qa304-committed-before-response-loss",
      },
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      loseResponse,
      replayState,
    );

  const firstAttempt = await invoke(true);
  expect(firstAttempt.status).toBe(500);
  expect(firstAttempt.body).toEqual({ error: "ACTION_FAILED" });
  expect(firstAttempt.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(firstAttempt.body)).not.toMatch(
    /ECONNRESET|CREATE_OFFER_RESPONSE_LOST_AFTER_COMMIT_PRIVATE_SENTINEL/,
  );
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(
    firstAttempt.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(1);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 0,
  });
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({
      name: "Currency contract fixture",
      demandId: "50000000-0000-4000-8000-000000000001",
      conditions: "qa304-committed-before-response-loss",
    }),
  });

  const replayAttempt = await invoke(false);
  expect(replayAttempt.status).toBe(200);
  expect(replayAttempt.body).toEqual(replayState.result);
  expect(replayAttempt.body).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(replayAttempt.wwwAuthenticate).toBeNull();
  expect(replayAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(
    replayAttempt.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(1);
  expect(replayState.createCount).toBe(1);
  expect(replayState.replayCount).toBe(1);
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
});

test("CREATE_OFFER route rejects a changed payload after a lost post-commit response without replacing the committed result", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa305-lost-response-changed-payload";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = (price: number, loseResponse = false) =>
    postCreateOffer(
      "USD",
      {
        idempotencyKey,
        conditions: "qa305-committed-before-response-loss",
        price,
      },
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      loseResponse,
      replayState,
    );

  const firstAttempt = await invoke(10, true);
  expect(firstAttempt.status).toBe(500);
  expect(firstAttempt.body).toEqual({ error: "ACTION_FAILED" });
  expect(firstAttempt.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(firstAttempt.body)).not.toMatch(
    /ECONNRESET|CREATE_OFFER_RESPONSE_LOST_AFTER_COMMIT_PRIVATE_SENTINEL|IDEMPOTENCY_KEY_REUSE/,
  );
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(
    firstAttempt.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(1);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 0,
  });
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({
      price: 10,
      conditions: "qa305-committed-before-response-loss",
    }),
  });

  const changedPayloadAttempt = await invoke(12);
  expect(changedPayloadAttempt.status).toBe(400);
  expect(changedPayloadAttempt.body).toEqual({ error: "IDEMPOTENCY_KEY_REUSE" });
  expect(changedPayloadAttempt.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(changedPayloadAttempt.body)).not.toMatch(
    /PRIVATE|XX000|CREATE_OFFER_RESPONSE_LOST_AFTER_COMMIT/i,
  );
  expect(changedPayloadAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(changedPayloadAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(
    changedPayloadAttempt.requests.filter(
      (request) => request.path === "/rest/v1/rpc/execute_create_offer_v1",
    ),
  ).toHaveLength(1);

  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 1,
  });
  expect(replayState.replayRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({
      price: 12,
      conditions: "qa305-committed-before-response-loss",
    }),
  });
  expect(replayState.replayRpcInput).not.toEqual(replayState.firstRpcInput);
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({ price: 10 }),
  });
  expect(replayState.result).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(replayState.createCount).toBe(1);
});

test("CREATE_OFFER route replays numerically equivalent payloads after input normalization", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa306-normalized-numeric-replay";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = (currency: unknown, price: unknown, quantity: unknown) =>
    postCreateOffer(
      currency,
      { idempotencyKey, price, quantity },
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      false,
      replayState,
    );

  // The first request uses numeric strings and surrounding currency whitespace.
  const firstAttempt = await invoke(" USD ", "10.00", "01");
  expect(firstAttempt.status).toBe(200);
  expect(firstAttempt.body).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(firstAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 0,
  });
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({
      currency: "USD",
      price: 10,
      quantity: 1,
    }),
  });

  // The second request uses canonical JSON number values and the already-normalized currency.
  const replayAttempt = await invoke("USD", 10, 1);
  expect(replayAttempt.status).toBe(200);
  expect(replayAttempt.body).toEqual(firstAttempt.body);
  expect(replayAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(replayAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 1,
  });
});

test("CREATE_OFFER route replays absent optional fields and explicit nulls after default normalization", async () => {
  const bearer = "Bearer qima-route-test-token";
  const idempotencyKey = "qa307-optional-defaults-replay";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const invoke = (optionalFields: Record<string, unknown>) =>
    postCreateOffer(
      "USD",
      { idempotencyKey, ...optionalFields },
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      undefined,
      false,
      200,
      200,
      undefined,
      undefined,
      undefined,
      null,
      null,
      null,
      null,
      false,
      false,
      replayState,
    );

  // Omitted optional fields are normalized by the route to documented defaults.
  const firstAttempt = await invoke({});
  expect(firstAttempt.status).toBe(200);
  expect(firstAttempt.body).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(firstAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(firstAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 0,
  });
  expect(replayState.firstRpcInput).toMatchObject({
    p_idempotency_key: idempotencyKey,
    p_input: expect.objectContaining({
      pricingModel: "fixed",
      conditions: null,
      market: null,
      geography: null,
      attributes: {},
      documentationStatus: null,
      lifecycle: "draft",
      offerType: "supplier_offer",
    }),
  });

  // Explicit nulls must normalize to the same values as omitted fields.
  const replayAttempt = await invoke({
    pricingModel: null,
    conditions: null,
    market: null,
    geography: null,
    attributes: null,
    documentationStatus: null,
    lifecycle: null,
    offerType: null,
  });
  expect(replayAttempt.status).toBe(200);
  expect(replayAttempt.body).toEqual(firstAttempt.body);
  expect(replayAttempt.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(replayAttempt.requests.every((request) => request.authorization === bearer)).toBe(true);
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
  expect(replayState).toMatchObject({
    committed: true,
    createCount: 1,
    replayCount: 1,
  });
});

test("CREATE_OFFER route masks execution RPC errors across upstream HTTP statuses", async () => {
  const bearer = "Bearer qima-route-test-token";

  for (const upstreamStatus of [400, 401, 403, 500]) {
    const label = "execution RPC HTTP " + upstreamStatus;
    const sentinel = "EXECUTE_CREATE_OFFER_PRIVATE_SENTINEL_" + upstreamStatus;
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      upstreamStatus,
      200,
      undefined,
      sentinel,
    );

    expect(result.status, label).toBe(500);
    expect(result.body, label).toEqual({ error: "ACTION_FAILED" });
    expect(JSON.stringify(result.body), label).not.toContain(sentinel);
    expect(result.wwwAuthenticate, label).toBeNull();
    expect(result.requests.map((request) => request.path), label).toEqual([
      "/auth/v1/user",
      "/rest/v1/profiles",
      "/rest/v1/dt_memberships",
      "/rest/v1/rpc/get_action_definition_v1",
      "/rest/v1/rpc/execute_create_offer_v1",
    ]);
    expect(
      result.requests.every((request) => request.authorization === bearer),
      label,
    ).toBe(true);
  }
});


test("CREATE_OFFER route exposes only the allowlisted SQL error and never leaks PostgREST details or hints", async () => {
  const bearer = "Bearer qima-route-test-token";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];

  const domainConflict = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    400,
    200,
    undefined,
    "IDEMPOTENCY_KEY_REUSE",
    undefined,
    "IDEMPOTENCY_DETAILS_PRIVATE_SENTINEL",
    "IDEMPOTENCY_HINT_PRIVATE_SENTINEL",
  );

  expect(domainConflict.status).toBe(400);
  expect(domainConflict.body).toEqual({ error: "IDEMPOTENCY_KEY_REUSE" });
  expect(domainConflict.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(domainConflict.body)).not.toMatch(
    /IDEMPOTENCY_(?:DETAILS|HINT)_PRIVATE_SENTINEL|XX000/i,
  );
  expect(domainConflict.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(domainConflict.requests.every((request) => request.authorization === bearer)).toBe(true);

  const runningConflict = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    400,
    200,
    undefined,
    "ACTION_ALREADY_RUNNING",
    undefined,
    "RUNNING_DETAILS_PRIVATE_SENTINEL",
    "RUNNING_HINT_PRIVATE_SENTINEL",
  );

  expect(runningConflict.status).toBe(400);
  expect(runningConflict.body).toEqual({ error: "ACTION_ALREADY_RUNNING" });
  expect(runningConflict.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(runningConflict.body)).not.toMatch(
    /RUNNING_(?:DETAILS|HINT)_PRIVATE_SENTINEL|XX000/i,
  );
  expect(runningConflict.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(runningConflict.requests.every((request) => request.authorization === bearer)).toBe(true);

  const internalFailure = await postCreateOffer(
    "USD",
    {},
    undefined,
    undefined,
    "succeeded",
    bearer,
    200,
    200,
    200,
    "30000000-0000-4000-8000-000000000001",
    false,
    400,
    200,
    undefined,
    "duplicate key value violates unique constraint PRIVATE_INTERNAL_MESSAGE_SENTINEL",
    undefined,
    "EXECUTE_DETAILS_PRIVATE_SENTINEL",
    "EXECUTE_HINT_PRIVATE_SENTINEL",
  );

  expect(internalFailure.status).toBe(500);
  expect(internalFailure.body).toEqual({ error: "ACTION_FAILED" });
  expect(internalFailure.wwwAuthenticate).toBeNull();
  expect(JSON.stringify(internalFailure.body)).not.toMatch(
    /PRIVATE_(?:INTERNAL_MESSAGE|EXECUTE_DETAILS|EXECUTE_HINT)_SENTINEL|XX000/i,
  );
  expect(internalFailure.requests.map((request) => request.path)).toEqual(expectedPaths);
  expect(internalFailure.requests.every((request) => request.authorization === bearer)).toBe(true);
});

test("CREATE_OFFER route matches allowlisted SQL error messages exactly", async () => {
  const bearer = "Bearer qima-route-test-token";
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];
  const nearMisses = [
    { label: "trailing whitespace", message: "IDEMPOTENCY_KEY_REUSE " },
    { label: "suffix after allowlisted code", message: "IDEMPOTENCY_KEY_REUSE: PRIVATE_INTERNAL_SENTINEL" },
    { label: "lowercase variant", message: "idempotency_key_reuse" },
    { label: "SQLSTATE-prefixed text", message: "XX000: IDEMPOTENCY_KEY_REUSE" },
    { label: "private prefix before allowlisted code", message: "PRIVATE_INTERNAL_SENTINEL IDEMPOTENCY_KEY_REUSE" },
  ];

  for (const [index, fixture] of nearMisses.entries()) {
    const details = `ALLOWLIST_DETAILS_PRIVATE_SENTINEL_${index}`;
    const hint = `ALLOWLIST_HINT_PRIVATE_SENTINEL_${index}`;
    const result = await postCreateOffer(
      "USD",
      {},
      undefined,
      undefined,
      "succeeded",
      bearer,
      200,
      200,
      200,
      "30000000-0000-4000-8000-000000000001",
      false,
      400,
      200,
      undefined,
      fixture.message,
      undefined,
      details,
      hint,
    );

    expect(result.status, fixture.label).toBe(500);
    expect(result.body, fixture.label).toEqual({ error: "ACTION_FAILED" });
    expect(result.wwwAuthenticate, fixture.label).toBeNull();
    expect(JSON.stringify(result.body), fixture.label).not.toContain(fixture.message);
    expect(JSON.stringify(result.body), fixture.label).not.toMatch(
      /XX000|PRIVATE_INTERNAL_SENTINEL|ALLOWLIST_(?:DETAILS|HINT)_PRIVATE_SENTINEL/,
    );
    expect(result.requests.map((request) => request.path), fixture.label).toEqual(expectedPaths);
    expect(
      result.requests.every((request) => request.authorization === bearer),
      fixture.label,
    ).toBe(true);
    expect(
      result.requests.filter((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
      fixture.label,
    ).toHaveLength(1);
  }
});

type RuntimeRpcRedirectPath =
  | "/rest/v1/rpc/get_action_definition_v1"
  | "/rest/v1/rpc/execute_create_offer_v1";

async function postCreateOfferWithRuntimeRpcRedirect(
  redirectPath: RuntimeRpcRedirectPath,
  redirectStatus: 301 | 302 | 303 | 307 | 308 | null,
) {
  const serverRequests: Array<{ path: string; method: string }> = [];
  const serverAuthHeaders: Array<{
    path: string;
    authorization: string | undefined;
    apikey: string | undefined;
  }> = [];
  let redirectTargetHits = 0;
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    serverRequests.push({ path, method: request.method ?? "GET" });
    serverAuthHeaders.push({
      path,
      authorization: request.headers.authorization,
      apikey: typeof request.headers.apikey === "string" ? request.headers.apikey : undefined,
    });

    if (path === "/auth/v1/user") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        id: "40000000-0000-4000-8000-000000000001",
        aud: "authenticated",
        role: "authenticated",
        email: "runtime-rpc-redirect@example.invalid",
      }));
      return;
    }

    if (path === "/rest/v1/profiles") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ actor_id: "30000000-0000-4000-8000-000000000001" }));
      return;
    }

    if (path === "/rest/v1/dt_memberships") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify([
        { tenant_id: "20000000-0000-4000-8000-000000000001" },
      ]));
      return;
    }

    if (path === redirectPath && redirectStatus !== null) {
      response.writeHead(redirectStatus, {
        Location: "/redirect-target",
        "Content-Type": "application/json",
      });
      response.end(JSON.stringify({ message: "Runtime RPC redirect fixture" }));
      return;
    }

    if (path === "/rest/v1/rpc/get_action_definition_v1") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify([{
        action_key: "CREATE_OFFER",
        version: 1,
        status: "published",
      }]));
      return;
    }

    if (path === "/rest/v1/rpc/execute_create_offer_v1") {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        executionId: "10000000-0000-4000-8000-000000000001",
        status: "succeeded",
        objectId: "50000000-0000-4000-8000-000000000001",
        result: { offerId: "70000000-0000-4000-8000-000000000001" },
      }));
      return;
    }

    if (path === "/redirect-target") {
      redirectTargetHits += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      if (redirectPath === "/rest/v1/rpc/get_action_definition_v1") {
        response.end(JSON.stringify([{
          action_key: "CREATE_OFFER",
          version: 1,
          status: "published",
        }]));
      } else {
        response.end(JSON.stringify({
          executionId: "10000000-0000-4000-8000-000000000001",
          status: "succeeded",
          objectId: "50000000-0000-4000-8000-000000000001",
          result: { offerId: "70000000-0000-4000-8000-000000000001" },
        }));
      }
      return;
    }

    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Unexpected local runtime RPC fixture request" }));
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Could not resolve the local runtime RPC redirect fixture address");
  }

  const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const originalWebSocket = globalThis.WebSocket;

  if (typeof globalThis.WebSocket === "undefined") {
    globalThis.WebSocket = class MockWebSocket {} as unknown as typeof WebSocket;
  }
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:" + address.port;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "ci-placeholder-anon-key";

  try {
    const response = await POST(
      new Request("http://qima.test/api/actions/create-offer", {
        method: "POST",
        headers: {
          authorization: "Bearer qima-native-runtime-rpc-redirect-test-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: "Native runtime RPC redirect fixture",
          demandId: "50000000-0000-4000-8000-000000000001",
          productMasterId: "60000000-0000-4000-8000-000000000001",
          quantity: 1,
          price: 10,
          currency: "USD",
        }),
      }),
    );

    return {
      status: response.status,
      body: await response.json(),
      serverRequests,
      serverAuthHeaders,
      redirectTargetHits,
    };
  } finally {
    if (originalSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;

    if (originalAnonKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;

    globalThis.WebSocket = originalWebSocket;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("CREATE_OFFER runtime does not follow real Supabase action-definition RPC redirects", async () => {
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
  ];

  for (const status of [301, 302, 303, 307, 308] as const) {
    const result = await postCreateOfferWithRuntimeRpcRedirect(
      "/rest/v1/rpc/get_action_definition_v1",
      status,
    );

    expect(result.status, "Action definition RPC HTTP " + status).toBe(500);
    expect(result.body, "Action definition RPC HTTP " + status).toEqual({
      error: "ACTION_FAILED",
    });
    expect(result.serverRequests.map((request) => request.path), "Action definition RPC HTTP " + status).toEqual(expectedPaths);
    expect(
      result.serverRequests.filter((request) => request.path === "/rest/v1/rpc/get_action_definition_v1"),
      "Action definition RPC HTTP " + status,
    ).toEqual([{ path: "/rest/v1/rpc/get_action_definition_v1", method: "POST" }]);
    expect(result.redirectTargetHits, "Action definition RPC HTTP " + status).toBe(0);
    expectRuntimeRpcAuthorizationHeaders(result.serverAuthHeaders, 4);
  }
});

test("CREATE_OFFER runtime does not follow real Supabase execution RPC redirects", async () => {
  const expectedPaths = [
    "/auth/v1/user",
    "/rest/v1/profiles",
    "/rest/v1/dt_memberships",
    "/rest/v1/rpc/get_action_definition_v1",
    "/rest/v1/rpc/execute_create_offer_v1",
  ];

  for (const status of [301, 302, 303, 307, 308] as const) {
    const result = await postCreateOfferWithRuntimeRpcRedirect(
      "/rest/v1/rpc/execute_create_offer_v1",
      status,
    );

    expect(result.status, "Execution RPC HTTP " + status).toBe(500);
    expect(result.body, "Execution RPC HTTP " + status).toEqual({
      error: "ACTION_FAILED",
    });
    expect(result.serverRequests.map((request) => request.path), "Execution RPC HTTP " + status).toEqual(expectedPaths);
    expect(
      result.serverRequests.filter((request) => request.path === "/rest/v1/rpc/execute_create_offer_v1"),
      "Execution RPC HTTP " + status,
    ).toEqual([{ path: "/rest/v1/rpc/execute_create_offer_v1", method: "POST" }]);
    expect(result.redirectTargetHits, "Execution RPC HTTP " + status).toBe(0);
    expectRuntimeRpcAuthorizationHeaders(result.serverAuthHeaders, 5);
  }
});


test("CREATE_OFFER runtime preserves successful RPC execution when upstream does not redirect", async () => {
  const result = await postCreateOfferWithRuntimeRpcRedirect(
    "/rest/v1/rpc/execute_create_offer_v1",
    null,
  );

  expect(result.status).toBe(200);
  expect(result.body).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    objectId: "50000000-0000-4000-8000-000000000001",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(result.serverRequests).toEqual([
    { path: "/auth/v1/user", method: "GET" },
    { path: "/rest/v1/profiles", method: "GET" },
    { path: "/rest/v1/dt_memberships", method: "GET" },
    { path: "/rest/v1/rpc/get_action_definition_v1", method: "POST" },
    { path: "/rest/v1/rpc/execute_create_offer_v1", method: "POST" },
  ]);
  expect(result.redirectTargetHits).toBe(0);
  expectRuntimeRpcAuthorizationHeaders(result.serverAuthHeaders, 5);
});

function expectRuntimeRpcAuthorizationHeaders(
  headers: Array<{
    path: string;
    authorization: string | undefined;
    apikey: string | undefined;
  }>,
  expectedCount: number,
) {
  expect(headers).toHaveLength(expectedCount);
  expect(
    headers.every(
      ({ authorization, apikey }) =>
        authorization === "Bearer qima-native-runtime-rpc-redirect-test-token" &&
        apikey === "ci-placeholder-anon-key",
    ),
  ).toBe(true);
}


test("CREATE_OFFER route replays the committed result after the first RPC response is lost", async () => {
  const replayState: CreateOfferReplayState = {
    committed: false,
    result: null,
    createCount: 0,
    replayCount: 0,
    firstRpcInput: null,
    replayRpcInput: null,
  };
  const idempotencyKey = "qima-post-commit-response-loss-key";
  const overrides = { idempotencyKey, correlationId: "qima-post-commit-response-loss-correlation", name: "Response-loss recovery fixture" };
  const first = await postCreateOffer(
    "USD", overrides, undefined, undefined, "succeeded",
    "Bearer qima-route-test-token", 200, 200, 200,
    "30000000-0000-4000-8000-000000000001", false, 200, 200,
    { action_key: "CREATE_OFFER", version: 1, status: "published" },
    "CREATE_OFFER RPC unavailable", "Action definition lookup unavailable",
    null, null, null, null, false, true, replayState,
  );

  expect(first.status).toBe(500);
  expect(first.body).toEqual({ error: "ACTION_FAILED" });
  expect(replayState.committed).toBe(true);
  expect(replayState.createCount).toBe(1);
  expect(replayState.replayCount).toBe(0);

  const retry = await postCreateOffer(
    "USD", overrides, undefined, undefined, "succeeded",
    "Bearer qima-route-test-token", 200, 200, 200,
    "30000000-0000-4000-8000-000000000001", false, 200, 200,
    { action_key: "CREATE_OFFER", version: 1, status: "published" },
    "CREATE_OFFER RPC unavailable", "Action definition lookup unavailable",
    null, null, null, null, false, false, replayState,
  );

  expect(retry.status).toBe(200);
  expect(retry.body).toMatchObject({
    executionId: "10000000-0000-4000-8000-000000000001",
    status: "succeeded",
    result: { offerId: "70000000-0000-4000-8000-000000000001" },
  });
  expect(replayState.createCount).toBe(1);
  expect(replayState.replayCount).toBe(1);
  expect(replayState.replayRpcInput).toEqual(replayState.firstRpcInput);
});
