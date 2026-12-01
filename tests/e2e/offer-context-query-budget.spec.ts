import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import * as ts from "typescript";

function findNodes<T extends ts.Node>(
  root: ts.Node,
  predicate: (node: ts.Node) => node is T,
): T[] {
  const matches: T[] = [];
  const visit = (node: ts.Node) => {
    if (predicate(node)) matches.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  return matches;
}

function isFromCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && node.expression.name.text === "from";
}

function isRpcCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && node.expression.name.text === "rpc";
}

const collectionIterationMethods = new Set([
  "map",
  "forEach",
  "flatMap",
  "reduce",
  "reduceRight",
  "filter",
  "some",
  "every",
  "find",
  "findIndex",
  "findLast",
  "findLastIndex",
]);

function isCollectionIterationCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && collectionIterationMethods.has(node.expression.name.text);
}

function unwrapCallbackExpression(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (
    ts.isParenthesizedExpression(current)
    || ts.isAsExpression(current)
    || ts.isTypeAssertionExpression(current)
    || ts.isNonNullExpression(current)
    || ts.isSatisfiesExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function getStaticPropertyName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
    return name.text;
  }
  if (ts.isComputedPropertyName(name)) {
    const expression = unwrapCallbackExpression(name.expression);
    if (
      ts.isStringLiteral(expression)
      || ts.isNoSubstitutionTemplateLiteral(expression)
      || ts.isNumericLiteral(expression)
    ) {
      return expression.text;
    }
  }
  return null;
}

function getStaticCallbackPropertyAccess(
  expression: ts.Expression,
): { objectName: string; propertyName: string } | null {
  if (
    ts.isPropertyAccessExpression(expression)
    && ts.isIdentifier(expression.expression)
  ) {
    return {
      objectName: expression.expression.text,
      propertyName: expression.name.text,
    };
  }

  if (
    ts.isElementAccessExpression(expression)
    && ts.isIdentifier(expression.expression)
    && expression.argumentExpression
  ) {
    const argument = unwrapCallbackExpression(expression.argumentExpression);
    if (
      ts.isStringLiteral(argument)
      || ts.isNoSubstitutionTemplateLiteral(argument)
      || ts.isNumericLiteral(argument)
    ) {
      return {
        objectName: expression.expression.text,
        propertyName: argument.text,
      };
    }
  }

  return null;
}

type CallbackDeclarationIndex = {
  functionDeclarationsByName: Map<string, ts.FunctionDeclaration[]>;
  variableDeclarationsByName: Map<string, ts.VariableDeclaration[]>;
};

function createCallbackDeclarationIndex(root: ts.Node): CallbackDeclarationIndex {
  const functionDeclarationsByName = new Map<string, ts.FunctionDeclaration[]>();
  const variableDeclarationsByName = new Map<string, ts.VariableDeclaration[]>();

  const add = <T>(map: Map<string, T[]>, name: string, declaration: T) => {
    const declarations = map.get(name);
    if (declarations) {
      declarations.push(declaration);
    } else {
      map.set(name, [declaration]);
    }
  };

  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name) {
      add(functionDeclarationsByName, node.name.text, node);
    }
    if (
      ts.isVariableDeclaration(node)
      && ts.isIdentifier(node.name)
      && node.initializer !== undefined
    ) {
      add(variableDeclarationsByName, node.name.text, node);
    }
    ts.forEachChild(node, visit);
  };

  visit(root);
  return { functionDeclarationsByName, variableDeclarationsByName };
}

function getIterationCallbacksFromExpression(
  expression: ts.Expression,
  index: CallbackDeclarationIndex,
  visited = new Set<string>(),
): ts.FunctionLikeDeclaration[] {
  const callback = unwrapCallbackExpression(expression);
  if (ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) {
    return [callback];
  }

  if (ts.isIdentifier(callback)) {
    const key = `identifier:${callback.text}`;
    if (visited.has(key)) return [];
    visited.add(key);

    const functions = index.functionDeclarationsByName.get(callback.text) ?? [];
    const declarations = index.variableDeclarationsByName.get(callback.text) ?? [];

    return [
      ...functions,
      ...declarations.flatMap((declaration) =>
        getIterationCallbacksFromExpression(declaration.initializer!, index, visited),
      ),
    ];
  }

  const propertyAccess = getStaticCallbackPropertyAccess(callback);
  if (!propertyAccess) return [];

  const key = `property:${propertyAccess.objectName}.${propertyAccess.propertyName}`;
  if (visited.has(key)) return [];
  visited.add(key);

  const objectDeclarations = (index.variableDeclarationsByName.get(propertyAccess.objectName) ?? [])
    .filter((declaration) =>
      ts.isObjectLiteralExpression(unwrapCallbackExpression(declaration.initializer!)),
    );

  return objectDeclarations.flatMap((declaration) => {
    const initializer = unwrapCallbackExpression(declaration.initializer!);
    if (!ts.isObjectLiteralExpression(initializer)) return [];

    return initializer.properties.flatMap((property) => {
      if (
        !ts.isPropertyAssignment(property)
        && !ts.isMethodDeclaration(property)
        && !ts.isShorthandPropertyAssignment(property)
      ) {
        return [];
      }
      if (getStaticPropertyName(property.name) !== propertyAccess.propertyName) {
        return [];
      }
      if (ts.isPropertyAssignment(property)) {
        return getIterationCallbacksFromExpression(property.initializer, index, visited);
      }
      if (ts.isMethodDeclaration(property)) return [property];
      return getIterationCallbacksFromExpression(property.name, index, visited);
    });
  });
}

function getIterationCallbacks(root: ts.Node): ts.FunctionLikeDeclaration[] {
  const iterationCalls = findNodes(root, isCollectionIterationCall);
  if (iterationCalls.length === 0) return [];

  // Build one declaration index per source tree instead of rescanning the whole AST
  // for every named callback or object-property callback.
  const index = createCallbackDeclarationIndex(root);
  const callbacks = iterationCalls.flatMap((call) => {
    const argument = call.arguments[0];
    return argument ? getIterationCallbacksFromExpression(argument, index) : [];
  });
  return [...new Set(callbacks)];
}

function hasIterationAncestor(node: ts.Node): boolean {
  let current = node.parent;
  while (current) {
    if (ts.isIterationStatement(current, false)) return true;
    if (ts.isFunctionLike(current)) return false;
    current = current.parent;
  }
  return false;
}

function findCallsInsideIteration<T extends ts.CallExpression>(
  root: ts.Node,
  predicate: (node: ts.Node) => node is T,
): T[] {
  const callbackCalls = getIterationCallbacks(root).flatMap((callback) =>
    findNodes(callback, predicate),
  );
  const loopCalls = findNodes(root, predicate).filter(hasIterationAncestor);
  return [...new Set([...callbackCalls, ...loopCalls])];
}

function isActionDispatchCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isIdentifier(node.expression)
    && node.expression.text === "executeUniversalAction";
}

function isPromiseAllCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && node.expression.name.text === "all"
    && ts.isIdentifier(node.expression.expression)
    && node.expression.expression.text === "Promise";
}

function isInCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && node.expression.name.text === "in";
}

function isSelectCall(node: ts.Node): node is ts.CallExpression {
  return ts.isCallExpression(node)
    && ts.isPropertyAccessExpression(node.expression)
    && node.expression.name.text === "select";
}

test("query budget guard detects Supabase calls in array callbacks, named aliases and loop bodies", () => {
  const sourceFile = ts.createSourceFile(
    "synthetic-query-budget.ts",
    `
      function sample(items: string[]) {
        items.forEach(() => supabase.from("per-item"));
        items.flatMap(() => supabase.rpc("per-item"));
        function loadTable(item: string) { return supabase.from("named-per-item"); }
        const loadRpc = (item: string) => supabase.rpc("named-per-item");
        const loadTableAlias = loadTable;
        const loadRpcAlias = loadRpc;
        const loadRpcAlias2 = loadRpcAlias;
        const cycleA = cycleB;
        const cycleB = cycleA;
        function loadFromObject(item: string) { return supabase.from("object-function-declaration"); }
        const callbackHandlers = {
          table: (item: string) => supabase.from("object-property-arrow"),
          rpc(item: string) { return supabase.rpc("object-property-method"); },
          declared: loadFromObject,
        };
        const tableHandlerAlias = callbackHandlers.table;
        const indexedHandlerAlias = callbackHandlers["table"];
        const cycleHandlers = { run: cycleHandlers.run };
        const wrappedArgumentAs = (item: string) => supabase.from("wrapped-as");
        const wrappedArgumentSatisfies = (item: string) => supabase.rpc("wrapped-satisfies");
        const wrappedArgumentNonNull = (item: string) => supabase.from("wrapped-non-null");
        const wrappedInitializer = ((item: string) => supabase.rpc("wrapped-initializer")) as (item: string) => unknown;
        items.map(loadTableAlias);
        items.forEach(loadRpcAlias2);
        items.map(cycleA);
        items.map(callbackHandlers.table);
        items.forEach(callbackHandlers.rpc);
        items.flatMap(callbackHandlers.declared);
        items.map(tableHandlerAlias);
        items.forEach(indexedHandlerAlias);
        items.map(cycleHandlers.run);
        items.map((wrappedArgumentAs as (item: string) => unknown));
        items.forEach(wrappedArgumentSatisfies satisfies (item: string) => unknown);
        items.flatMap(wrappedArgumentNonNull!);
        items.map(wrappedInitializer);
        for (const item of items) supabase.from("loop");
        while (false) supabase.rpc("loop");
      }
    `,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );

  const repeatedCalls = [
    ...findCallsInsideIteration(sourceFile, isFromCall),
    ...findCallsInsideIteration(sourceFile, isRpcCall),
  ];
  expect(repeatedCalls).toHaveLength(13);
});

test("getOfferContext keeps Supabase reads grouped outside per-attribute map callbacks", () => {
  const source = readFileSync(
    `${process.cwd()}/app/offers/actions.ts`,
    "utf8",
  );
  const sourceFile = ts.createSourceFile(
    "app/offers/actions.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const getOfferContext = findNodes(
    sourceFile,
    (node): node is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(node) && node.name?.text === "getOfferContext",
  )[0];

  if (!getOfferContext) throw new Error("getOfferContext function must remain discoverable");

  const fromCalls = findNodes(getOfferContext, isFromCall);
  const tables = fromCalls.map((call) =>
    call.arguments[0] && ts.isStringLiteral(call.arguments[0]) ? call.arguments[0].text : "<dynamic>",
  ).sort();

  expect(tables).toEqual([
    "attribute_definitions",
    "attribute_options",
    "attribute_units",
    "demands",
    "product_master_attributes",
    "product_masters",
  ]);

  const projections = findNodes(getOfferContext, isSelectCall).map((call) => {
    const projection = call.arguments[0];
    return projection && ts.isStringLiteral(projection) ? projection.text : "<dynamic>";
  }).sort();

  expect(projections).toEqual([
    "attribute_definition_id, label, code, sort_order",
    "attribute_key, attribute_value, value_type, is_required, attribute_definition_id, unit_id",
    "id, code, name, canonical_name",
    "id, name, value_type",
    "id, symbol, name",
    "scope",
  ]);
  expect(projections).not.toContain("*");

  const nestedSupabaseCalls = [
    ...findCallsInsideIteration(getOfferContext, isFromCall),
    ...findCallsInsideIteration(getOfferContext, isRpcCall),
  ];

  expect(
    nestedSupabaseCalls,
    "Supabase table reads and RPC calls must not be issued once per attribute",
  ).toHaveLength(0);
  const parallelWaves = findNodes(getOfferContext, isPromiseAllCall);
  expect(parallelWaves).toHaveLength(2);
  expect(findNodes(parallelWaves[0], isFromCall).map((call) =>
    call.arguments[0] && ts.isStringLiteral(call.arguments[0]) ? call.arguments[0].text : "<dynamic>",
  ).sort()).toEqual(["product_master_attributes", "product_masters"]);
  expect(findNodes(parallelWaves[1], isFromCall).map((call) =>
    call.arguments[0] && ts.isStringLiteral(call.arguments[0]) ? call.arguments[0].text : "<dynamic>",
  ).sort()).toEqual(["attribute_definitions", "attribute_options", "attribute_units"]);
  expect(findNodes(parallelWaves[1], isInCall)).toHaveLength(3);
  expect(findNodes(getOfferContext, isInCall)).toHaveLength(3);
});


test("getCurrentProfile keeps authentication and tenant lookups bounded", () => {
  const source = readFileSync(
    `${process.cwd()}/app/offers/actions.ts`,
    "utf8",
  );
  const sourceFile = ts.createSourceFile(
    "app/offers/actions.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const getCurrentProfile = findNodes(
    sourceFile,
    (node): node is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(node) && node.name?.text === "getCurrentProfile",
  )[0];

  if (!getCurrentProfile) throw new Error("getCurrentProfile function must remain discoverable");

  const tables = findNodes(getCurrentProfile, isFromCall).map((call) =>
    call.arguments[0] && ts.isStringLiteral(call.arguments[0]) ? call.arguments[0].text : "<dynamic>",
  ).sort();
  expect(tables).toEqual(["dt_memberships", "profiles"]);

  const projections = findNodes(getCurrentProfile, isSelectCall).map((call) => {
    const projection = call.arguments[0];
    return projection && ts.isStringLiteral(projection) ? projection.text : "<dynamic>";
  }).sort();
  expect(projections).toEqual(["actor_id", "tenant_id"]);
  expect(findNodes(getCurrentProfile, isFromCall)).toHaveLength(2);
  expect(getCurrentProfile.getText(sourceFile).split("supabase.auth.getUser()")).toHaveLength(2);

  expect([
    ...findCallsInsideIteration(getCurrentProfile, isFromCall),
    ...findCallsInsideIteration(getCurrentProfile, isRpcCall),
  ]).toHaveLength(0);
});


test("createOffer keeps demand lookup and action dispatch bounded independently of attribute count", () => {
  const source = readFileSync(
    `${process.cwd()}/app/offers/actions.ts`,
    "utf8",
  );
  const sourceFile = ts.createSourceFile(
    "app/offers/actions.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const createOffer = findNodes(
    sourceFile,
    (node): node is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(node) && node.name?.text === "createOffer",
  )[0];

  if (!createOffer) throw new Error("createOffer function must remain discoverable");

  const demandReads = findNodes(createOffer, isFromCall);
  expect(demandReads).toHaveLength(1);
  expect(demandReads[0].arguments[0]).toBeDefined();
  expect(ts.isStringLiteral(demandReads[0].arguments[0])).toBe(true);
  expect((demandReads[0].arguments[0] as ts.StringLiteral).text).toBe("demands");

  const projections = findNodes(createOffer, isSelectCall).map((call) => {
    const projection = call.arguments[0];
    return projection && ts.isStringLiteral(projection) ? projection.text : "<dynamic>";
  });
  expect(projections).toEqual(["id, target_market, scope"]);
  expect(projections).not.toContain("*");

  const actionDispatches = findNodes(createOffer, isActionDispatchCall);
  expect(actionDispatches).toHaveLength(1);

  const repeatedSupabaseCalls = [
    ...findCallsInsideIteration(createOffer, isFromCall),
    ...findCallsInsideIteration(createOffer, isRpcCall),
  ];
  expect(
    repeatedSupabaseCalls,
    "attribute mapping and other iteration callbacks/loops must not issue Supabase reads or RPC calls per item",
  ).toHaveLength(0);

  const repeatedActionDispatches = findCallsInsideIteration(createOffer, isActionDispatchCall);
  expect(
    repeatedActionDispatches,
    "action dispatch must stay outside per-item callbacks and loops",
  ).toHaveLength(0);
});


test("CREATE_OFFER idempotency benchmark is isolated and runs once per PostgreSQL job", () => {
  const runtime = readFileSync(
    `${process.cwd()}/tests/sql/create-offer-runtime.sql`,
    "utf8",
  );
  const runner = readFileSync(
    `${process.cwd()}/tests/sql/run-create-offer-idempotency-benchmark.sh`,
    "utf8",
  );
  const benchmark = readFileSync(
    `${process.cwd()}/tests/sql/benchmark-create-offer-idempotency-lookup.sql`,
    "utf8",
  );
  const workflow = readFileSync(
    `${process.cwd()}/.github/workflows/ci.yml`,
    "utf8",
  );

  expect(runtime).not.toContain("benchmark-create-offer-idempotency-lookup.sql");
  expect(runner).toContain("DATABASE_URL must target qima_test on a loopback host");
  expect(runner).toContain("localhost|");
  expect(runner).toContain("5432/qima_test$");
  expect(runner).toContain("ON_ERROR_STOP=1");
  expect(benchmark).toContain("CREATE TEMP TABLE qima_idempotency_bench");
  expect(benchmark).toContain("CONSTRAINT qima_idempotency_bench_tenant_key UNIQUE (tenant_id, key)");
  expect(benchmark).toContain("'key-' || ((series.g - 1) / 100)::text");
  expect(benchmark).toContain("v_key := 'key-' || ((v_target - 1) / 100)::text;");
  expect(benchmark).toContain("v_same_key_rows <> 100");
  expect(benchmark).toContain("v_tenant_key_rows <> 1");
  expect(benchmark).toContain("QA486 tenant-scope rows=% same_key_tenants=% tenant_key_rows=%");
  expect(benchmark).toContain("ON COMMIT DROP");
  expect(benchmark).toContain("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)");
  expect(benchmark).toContain("Local Hit Blocks");
  expect(benchmark).toContain("Local Read Blocks");
  expect(benchmark).toContain("local_hits=% local_reads=% plan_guard=PASS");
  expect(benchmark).toContain("v_node_type IS DISTINCT FROM 'Index Scan'");
  expect(benchmark).toContain("v_index_name IS DISTINCT FROM 'qima_idempotency_bench_tenant_key'");
  expect(benchmark).toContain("v_actual_rows::integer IS DISTINCT FROM 1");
  expect(benchmark).toContain("cardinality(v_execution_times) <> 200");
  expect(benchmark).toContain("cardinality(v_planning_times) <> 200");
  expect(benchmark).toContain("samples=200");
  expect(benchmark).toContain("QA486 expected one-row composite index scan");
  const measuredLoopStart = benchmark.indexOf("FOR v_sample IN 1..200 LOOP");
  const measuredLoopExecute = benchmark.indexOf("EXECUTE v_sql INTO v_plan;", measuredLoopStart);
  const planGuardIndex = benchmark.indexOf("IF v_node_type IS DISTINCT FROM 'Index Scan'", measuredLoopStart);
  const measuredLoopEnd = benchmark.indexOf("    END LOOP;", planGuardIndex);
  expect(measuredLoopStart).toBeGreaterThanOrEqual(0);
  expect(measuredLoopExecute).toBeGreaterThan(measuredLoopStart);
  expect(planGuardIndex).toBeGreaterThan(measuredLoopExecute);
  expect(measuredLoopEnd).toBeGreaterThan(planGuardIndex);
  expect(benchmark).toContain("QA486 environment");
  for (const setting of [
    "server_version",
    "block_size",
    "shared_buffers",
    "work_mem",
    "effective_cache_size",
    "random_page_cost",
    "seq_page_cost",
    "effective_io_concurrency",
    "jit",
    "track_io_timing",
  ]) {
    expect(benchmark).toContain(`current_setting('${setting}')`);
  }
  expect(benchmark).toContain("ARRAY[1000, 10000, 100000]");
  expect(benchmark).toContain("percentile_cont(0.50)");
  expect(benchmark).toContain("percentile_cont(0.95)");
  expect(benchmark).toContain("ROLLBACK;");
  expect(benchmark).not.toContain("INSERT INTO public.");
  expect(workflow).toContain("Profile CREATE_OFFER idempotency lookup on PostgreSQL 16");
  expect(workflow).toContain("Profile CREATE_OFFER idempotency lookup on PostgreSQL 17.6");
});

test("query budget AST detector records a reproducible source-size baseline", () => {
  const summarize = (values: number[]) => {
    const sorted = [...values].sort((left, right) => left - right);
    return {
      medianMs: Number(sorted[Math.floor(sorted.length / 2)].toFixed(3)),
      p95Ms: Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)].toFixed(3)),
    };
  };

  for (const callbackCount of [8, 24, 48]) {
    const properties = Array.from({ length: callbackCount }, (_, index) => {
      const call = index % 2 === 0
        ? `supabase.from("table-${index}")`
        : `supabase.rpc("rpc-${index}")`;
      return `handler${index}: () => ${call},`;
    }).join("\n");
    const iterations = Array.from(
      { length: callbackCount },
      (_, index) => `items.forEach(handlers.handler${index});`,
    ).join("\n");
    const source = `
      const handlers = {
        ${properties}
      };
      function sample(items: string[]) {
        ${iterations}
      }
    `;

    const warmupFile = ts.createSourceFile(
      `synthetic-query-budget-warmup-${callbackCount}.ts`,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    for (let warmup = 0; warmup < 3; warmup += 1) {
      const calls = [
        ...findCallsInsideIteration(warmupFile, isFromCall),
        ...findCallsInsideIteration(warmupFile, isRpcCall),
      ];
      expect(calls).toHaveLength(callbackCount);
    }

    const parseTimes: number[] = [];
    const detectorTimes: number[] = [];
    let nodeCount = 0;

    for (let sample = 0; sample < 20; sample += 1) {
      const parseStarted = performance.now();
      const sourceFile = ts.createSourceFile(
        `synthetic-query-budget-${callbackCount}-${sample}.ts`,
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
      );
      parseTimes.push(performance.now() - parseStarted);

      if (sample === 0) {
        const visit = (node: ts.Node) => {
          nodeCount += 1;
          ts.forEachChild(node, visit);
        };
        visit(sourceFile);
      }

      const detectorStarted = performance.now();
      const calls = [
        ...findCallsInsideIteration(sourceFile, isFromCall),
        ...findCallsInsideIteration(sourceFile, isRpcCall),
      ];
      detectorTimes.push(performance.now() - detectorStarted);
      expect(calls).toHaveLength(callbackCount);
    }

    console.info("[QIMA_AST_BASELINE] " + JSON.stringify({
      callbackCount,
      sourceCharacters: source.length,
      nodeCount,
      samples: detectorTimes.length,
      parse: summarize(parseTimes),
      detector: summarize(detectorTimes),
    }));
  }
});
