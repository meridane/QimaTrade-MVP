import { createClient } from "@supabase/supabase-js";
import { executeAction, type ActionInput } from "./engine";
import type { ActionContext, ActionResult } from "./types";

export async function executeUniversalAction(
  context: ActionContext,
  input: ActionInput,
  accessToken: string,
): Promise<ActionResult> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
        // Keep RPC redirects visible; never let a redirect target supply action definitions or results.
        fetch: (input, init) => fetch(input, { ...init, redirect: "manual" }),
      },
    },
  );

  return executeAction(context, input, {
    getDefinition: async (actionKey, version) => {
      try {
        const { data, error } = await supabase.rpc("get_action_definition_v1", {
          p_action_key: actionKey,
          p_version: version,
        });
        if (error) throw new Error("ACTION_DEFINITION_LOOKUP_FAILED");
        const definition = Array.isArray(data) ? data[0] : data;
        if (!definition) return null;
        return {
          actionKey: definition.action_key,
          version: definition.version,
          status: definition.status,
        };
      } catch {
        // Definition lookup failures are infrastructure failures, never CREATE_OFFER domain errors.
        throw new Error("ACTION_DEFINITION_LOOKUP_FAILED");
      }
    },
    handlers: {
      CREATE_OFFER: async (actionContext, actionInput) => {
        const { data, error } = await supabase.rpc("execute_create_offer_v1", {
          p_tenant_id: actionContext.tenantId,
          p_idempotency_key: actionContext.idempotencyKey,
          p_input: actionInput,
          p_name: String(actionInput.name ?? "Offer"),
          p_demand_id: String(actionInput.demandId),
          p_product_master_id: String(actionInput.productMasterId),
          p_provider_actor_id: String(actionInput.providerActorId),
          p_quantity: Number(actionInput.quantity),
          p_price: Number(actionInput.price),
          p_currency: String(actionInput.currency),
          p_conditions: actionInput.conditions == null ? null : String(actionInput.conditions),
          p_market: actionInput.market == null ? null : String(actionInput.market),
          p_geography: actionInput.geography == null ? null : String(actionInput.geography),
          p_attributes: actionInput.attributes ?? {},
          p_documentation_status: actionInput.documentationStatus == null ? null : String(actionInput.documentationStatus),
          p_lifecycle: actionInput.lifecycle == null ? null : String(actionInput.lifecycle),
          p_offer_type: actionInput.offerType == null ? null : String(actionInput.offerType),
          p_pricing_model: actionInput.pricingModel == null ? null : String(actionInput.pricingModel),
        });
        if (error) throw new Error(error.message);
        return data as ActionResult;
      },
      PUBLISH_PRODUCT_REQUEST: async (actionContext, actionInput) => {
        const rawRequestId = actionInput.requestId ?? actionContext.objectId;
        const requestId = typeof rawRequestId === "string" ? rawRequestId.trim() : "";
        if (!requestId) throw new Error("PRODUCT_REQUEST_ID_REQUIRED");
        const { data, error } = await supabase.rpc("dt_publish_product_request", {
          p_request_id: requestId,
          p_user_id: actionContext.userId,
        });
        if (error) throw new Error(error.message);
        const result =
          data !== null && typeof data === "object" && !Array.isArray(data)
            ? (data as Record<string, unknown>)
            : null;
        const hasCamelDemandId = result !== null && Object.prototype.hasOwnProperty.call(result, "demandId");
        const hasSnakeDemandId = result !== null && Object.prototype.hasOwnProperty.call(result, "demand_id");
        if (
          (hasCamelDemandId && typeof result?.demandId !== "string") ||
          (hasSnakeDemandId && typeof result?.demand_id !== "string")
        ) {
          throw new Error("PUBLISH_RESULT_INVALID");
        }
        const camelDemandId = hasCamelDemandId ? (result?.demandId as string).trim() : "";
        const snakeDemandId = hasSnakeDemandId ? (result?.demand_id as string).trim() : "";
        if (
          (hasCamelDemandId && !camelDemandId) ||
          (hasSnakeDemandId && !snakeDemandId) ||
          (camelDemandId && snakeDemandId && camelDemandId.toLowerCase() !== snakeDemandId.toLowerCase())
        ) {
          throw new Error("PUBLISH_RESULT_INVALID");
        }
        const demandId = camelDemandId || snakeDemandId;
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!demandId || !uuidPattern.test(demandId)) throw new Error("PUBLISH_RESULT_INVALID");
        return {
          executionId: actionContext.correlationId,
          status: "succeeded",
          objectId: demandId,
          result: { requestId, demandId, source: "dt_publish_product_request" },
        };
      },
    },
  });
}
