import { NextRequest, NextResponse } from "next/server";
import { selectProductMaster } from "@/lib/decision-tree/server";
import { toPublicDecisionTreeSelectProductError } from "@/lib/decision-tree/select-product-public-errors";

const canonicalUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: NextRequest) {
  try {
    let parsedBody: unknown;
    try {
      parsedBody = await request.json();
    } catch {
      return badRequest("Invalid request body");
    }

    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
      return badRequest("sessionId and productMasterId are required");
    }

    const body = parsedBody as Record<string, unknown>;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const productMasterId = typeof body.productMasterId === "string" ? body.productMasterId : "";

    if (!sessionId || !productMasterId) {
      return badRequest("sessionId and productMasterId are required");
    }

    if (!canonicalUuidPattern.test(sessionId) || !canonicalUuidPattern.test(productMasterId)) {
      return badRequest("sessionId and productMasterId must be valid UUIDs");
    }

    const result = await selectProductMaster(sessionId, productMasterId);
    return NextResponse.json(result);
  } catch (error) {
    const publicError = toPublicDecisionTreeSelectProductError(error);
    return NextResponse.json({ error: publicError.message }, { status: publicError.status });
  }
}
