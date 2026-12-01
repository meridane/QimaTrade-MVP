import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const readSource = (path: string) => readFileSync(path, "utf8");

test("Decision Tree session persistence keeps state writes behind the RPC boundary", () => {
  const serverSource = readSource("lib/decision-tree/server.ts");
  const sessionTreeSource = readSource("lib/decision-tree/session-tree.ts");
  const sessionRouteSource = readSource("app/api/decision-tree/session/route.ts");
  const serviceProviderSessionRouteSource = readSource(
    "app/api/decision-tree/service-provider/session/route.ts",
  );
  const answerRouteSource = readSource("app/api/decision-tree/answer/route.ts");
  const selectProductRouteSource = readSource(
    "app/api/decision-tree/select-product/route.ts",
  );

  const sessionQueries = [
    ...serverSource.matchAll(
      /\\.from\\(\\s*["']dt_sessions["']\\s*\\)([\\s\\S]*?);/g,
    ),
  ];
  const sessionTreeQueries = [
    ...sessionTreeSource.matchAll(
      /\\.from\\(\\s*["']dt_sessions["']\\s*\\)([\\s\\S]*?);/g,
    ),
  ];

  expect(sessionQueries).toHaveLength(2);
  expect(sessionQueries.filter((match) => /\\.insert\\s*\\(/.test(match[1]))).toHaveLength(1);
  expect(sessionQueries.filter((match) => /\\.select\\s*\\(/.test(match[1]))).toHaveLength(2);
  expect(
    sessionQueries.some((match) => /\\.(?:update|delete|upsert)\\s*\\(/.test(match[1])),
  ).toBe(false);

  expect(sessionTreeQueries).toHaveLength(1);
  expect(sessionTreeQueries[0][1]).toMatch(/\\.select\\s*\\(/);
  expect(sessionTreeQueries[0][1]).not.toMatch(/\\.(?:insert|update|delete|upsert)\\s*\\(/);

  expect(serverSource).toMatch(/rpc\\(["']dt_submit_answer["']/);
  expect(serverSource).toMatch(/rpc\\(["']dt_select_product_master["']/);

  expect(sessionRouteSource).toContain("createDecisionSession(");
  expect(serviceProviderSessionRouteSource).toContain("createDecisionSession(");
  expect(answerRouteSource).toContain("submitAnswer(");
  expect(selectProductRouteSource).toContain("selectProductMaster(");

  const routeSources = [
    sessionRouteSource,
    serviceProviderSessionRouteSource,
    answerRouteSource,
    selectProductRouteSource,
  ].join("\\n");
  expect(routeSources).not.toMatch(/\\.from\\(\\s*["']dt_sessions["']\\s*\\)/);
});
