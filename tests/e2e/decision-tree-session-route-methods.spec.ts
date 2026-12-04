import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import * as ts from "typescript";

const HTTP_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

function exportedHttpMethods(source: string): string[] {
  const sourceFile = ts.createSourceFile(
    "route.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const methods = new Set<string>();

  const isExported = (node: ts.Node): boolean =>
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node)?.some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    ) ??
      false);

  for (const statement of sourceFile.statements) {
    if (
      ts.isFunctionDeclaration(statement) &&
      isExported(statement) &&
      statement.name &&
      HTTP_METHODS.has(statement.name.text)
    ) {
      methods.add(statement.name.text);
    }

    if (ts.isVariableStatement(statement) && isExported(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (
          ts.isIdentifier(declaration.name) &&
          HTTP_METHODS.has(declaration.name.text)
        ) {
          methods.add(declaration.name.text);
        }
      }
    }

    if (
      ts.isExportDeclaration(statement) &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
    ) {
      for (const element of statement.exportClause.elements) {
        if (HTTP_METHODS.has(element.name.text)) {
          methods.add(element.name.text);
        }
      }
    }
  }

  return [...methods].sort();
}

test("Decision Tree session creation route exposes POST only", () => {
  const source = readFileSync("app/api/decision-tree/session/route.ts", "utf8");

  expect(exportedHttpMethods(source)).toEqual(["POST"]);
  expect(source).toContain("createDecisionSession(");
  expect(source).toContain("getCurrentUser()");
  expect(source).toContain("getTenantForUser(user.id)");
});

test("route method scanner detects exported const and aliased HTTP handlers", () => {
  const source = [
    "const removeSession = async () => {};",
    "export const DELETE = removeSession;",
    "export { removeSession as PATCH };",
  ].join("\n");

  expect(exportedHttpMethods(source)).toEqual(["DELETE", "PATCH"]);
});

test("route method scanner ignores non-HTTP exports", () => {
  const source = [
    "export const runtime = 'nodejs';",
    "export function helper() {}",
    "export default function Page() {}",
  ].join("\n");

  expect(exportedHttpMethods(source)).toEqual([]);
});
