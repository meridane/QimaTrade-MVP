import { NextRequest, NextResponse } from "next/server";
import { selectProductMaster } from "@/lib/decision-tree/server";
import { toPublicDecisionTreeSelectProductError } from "@/lib/decision-tree/select-product-public-errors";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const productMasterId = typeof body.productMasterId === "string" ? body.productMasterId : "";

    if (!sessionId || !productMasterId) {
      return NextResponse.json({ error: "sessionId and productMasterId are required" }, { status: 400 });
    }

    const result = await selectProductMaster(sessionId, productMasterId);
    return NextResponse.json(result);
  } catch (error) {
    const publicError = toPublicDecisionTreeSelectProductError(error);
    return NextResponse.json({ error: publicError.message }, { status: publicError.status });
  }
}
