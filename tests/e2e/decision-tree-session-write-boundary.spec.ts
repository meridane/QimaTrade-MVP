import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const readSource = (path: string) => readFileSync(path, "utf8");

const collectSessionQueries = (source: string) => {
  const queries: string[] = [];
  const matcher = /\.from\(\s*(["'])dt_sessions\1\s*\)/g;
  let match: RegExpExecArray | null;

  while ((match = matcher.exec(source)) !== null) {
    const end = source.indexOf(";", matcher.lastIndex);
    queries.push(source.slice(matcher.lastIndex, end === -1 ? source.length : end));
  }

  return queries;
};

test("Decision Tree session persistence keeps state writes behind the RPC boundary across app entry points", () => {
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
  const productsRouteSource = readSource("app/api/decision-tree/products/route.ts");
  const decisionTreePageSource = readSource("app/decision-tree/page.tsx");
  const serviceProviderPageSource = readSource(
    "app/decision-tree/service-provider/page.tsx",
  );

  const sessionQueries = collectSessionQueries(serverSource);
  const sessionTreeQueries = collectSessionQueries(sessionTreeSource);

  expect(sessionQueries).toHaveLength(2);
  expect(sessionQueries.filter((query) => query.includes(".insert("))).toHaveLength(1);
  expect(sessionQueries.filter((query) => query.includes(".select("))).toHaveLength(2);
  expect(
    sessionQueries.some((query) =>
      [".update(", ".delete(", ".upsert("].some((method) => query.includes(method)),
    ),
  ).toBe(false);

  expect(sessionTreeQueries).toHaveLength(1);
  expect(sessionTreeQueries[0]).toContain(".select(");
  expect(
    [".insert(", ".update(", ".delete(", ".upsert("].some((method) =>
      sessionTreeQueries[0].includes(method),
    ),
  ).toBe(false);

  expect(serverSource).toContain('rpc("dt_submit_answer"');
  expect(serverSource).toContain('rpc("dt_select_product_master"');

  expect(sessionRouteSource).toContain("createDecisionSession(");
  expect(serviceProviderSessionRouteSource).toContain("createDecisionSession(");
  expect(answerRouteSource).toContain("submitAnswer(");
  expect(selectProductRouteSource).toContain("selectProductMaster(");

  const routeSources = [
    sessionRouteSource,
    serviceProviderSessionRouteSource,
    answerRouteSource,
    selectProductRouteSource,
    productsRouteSource,
    decisionTreePageSource,
    serviceProviderPageSource,
  ].join("\n");
  expect(/\.from\(\s*(["'])dt_sessions\1\s*\)/.test(routeSources)).toBe(false);
});


test("session query scanner recognizes both single- and double-quoted table names", () => {
  const source = [
    'client.from("dt_sessions").select("id");',
    "client.from('dt_sessions').update({ status: \"completed\" });",
  ].join("\n");

  const queries = collectSessionQueries(source);
  expect(queries).toHaveLength(2);
  expect(queries.some((query) => query.includes(".update("))).toBe(true);
});
