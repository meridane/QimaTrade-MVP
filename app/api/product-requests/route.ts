import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseOptionalPositiveQuantity } from "@/lib/product-requests/create-request-input";
import { resolveSingleTenantSelection } from "@/lib/product-requests/tenant-selection";

export async function POST(request: NextRequest) {
  try {
    let parsedBody: unknown;
    try {
      parsedBody = await request.json();
    } catch {
      return NextResponse.json({ error: "INVALID_REQUEST_BODY" }, { status: 400 });
    }

    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
      return NextResponse.json({ error: "INVALID_REQUEST_BODY" }, { status: 400 });
    }

    const body = parsedBody as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : null;
    const quantityResult = parseOptionalPositiveQuantity(body.quantity);
    if (!quantityResult.ok) {
      return NextResponse.json({ error: "quantity must be a positive number" }, { status: 400 });
    }
    const quantity = quantityResult.value;
    const unit = typeof body.unit === "string" ? body.unit.trim() : null;
    const productMasterId = typeof body.productMasterId === "string" ? body.productMasterId : "";
    const decisionSessionId = typeof body.decisionSessionId === "string" ? body.decisionSessionId : "";

    if (!title || !productMasterId || !decisionSessionId) {
      return NextResponse.json({ error: "title, productMasterId and decisionSessionId are required" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

    const { data: memberships, error: membershipError } = await supabase
      .from("dt_memberships")
      .select("tenant_id")
      .eq("user_id", authData.user.id);
    if (membershipError) throw membershipError;

    const tenantSelection = resolveSingleTenantSelection(memberships);
    if (!tenantSelection.ok && tenantSelection.reason === "missing") {
      return NextResponse.json({ error: "TENANT_MEMBERSHIP_REQUIRED" }, { status: 403 });
    }
    if (!tenantSelection.ok) {
      return NextResponse.json(
        {
          error: "TENANT_SELECTION_REQUIRED",
          message: "Select an active tenant before creating a product request.",
        },
        { status: 409 },
      );
    }
    const tenantId = tenantSelection.tenantId;

    const { data: session, error: sessionError } = await supabase
      .from("dt_sessions")
      .select("id")
      .eq("id", decisionSessionId)
      .eq("tenant_id", tenantId)
      .eq("user_id", authData.user.id)
      .single();
    if (sessionError || !session) return NextResponse.json({ error: "INVALID_DECISION_SESSION" }, { status: 400 });

    const { data: product, error: productError } = await supabase
      .from("product_masters")
      .select("id")
      .eq("id", productMasterId)
      .eq("status", "active")
      .single();
    if (productError || !product) return NextResponse.json({ error: "PRODUCT_MASTER_NOT_FOUND" }, { status: 400 });

    const { data, error } = await supabase
      .from("product_requests")
      .insert({
        tenant_id: tenantId,
        user_id: authData.user.id,
        decision_session_id: decisionSessionId,
        product_master_id: productMasterId,
        title,
        description,
        quantity,
        unit,
        status: "draft",
      })
      .select("id, title, description, quantity, unit, status, product_master_id, decision_session_id, created_at")
      .single();
    if (error) throw error;

    return NextResponse.json({ request: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create product request." }, { status: 500 });
  }
}
