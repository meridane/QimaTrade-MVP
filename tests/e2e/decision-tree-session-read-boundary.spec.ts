import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Decision Tree session reads authorize the session before loading its observations", () => {
  const source = readFileSync("lib/decision-tree/server.ts", "utf8");
  const start = source.indexOf("export async function loadSession(sessionId: string)");
  const end = source.indexOf("\nexport async function submitAnswer(", start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);

  const implementation = source.slice(start, end);
  const sessionLookup = implementation.indexOf('.from("dt_sessions")');
  const observationLookup = implementation.indexOf('.from("dt_observations")');

  expect(sessionLookup).toBeGreaterThanOrEqual(0);
  expect(observationLookup).toBeGreaterThan(sessionLookup);
  expect(implementation).toContain('.eq("id", sessionId)');
  expect(implementation).toContain('.eq("user_id", user.id)');
  expect(implementation).toContain('.eq("session_id", sessionId)');

  const sessionErrorCheck = implementation.indexOf("if (error) throw error;");
  expect(sessionErrorCheck).toBeGreaterThan(sessionLookup);
  expect(sessionErrorCheck).toBeLessThan(observationLookup);
  expect(implementation).toContain("if (observationsError) throw observationsError;");
});
