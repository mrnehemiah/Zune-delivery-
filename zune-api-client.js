/**
 * ZUNE API v1 client helper.
 * Pass this repository's existing authenticated Supabase client.
 * Only allowlisted routes are callable; the gateway forwards the caller JWT
 * and existing database RPCs enforce role and row-ownership checks.
 */
const ROUTE_PARAMS = {
  "/v1/health": [],
  "/v1/me": [],
  "/v1/services": [],
  "/v1/checkout/quote": ["items", "address", "coupon_code"],
  "/v1/seller/overview": [],
  "/v1/delivery/driver/queue": [],
  "/v1/delivery/seller/queue": [],
  "/v1/delivery/buyer/tracking": ["delivery_id"],
  "/v1/delivery/admin/tracking": ["delivery_id"],
};

export async function requestZuneApi(supabase, route, params = {}) {
  if (!supabase?.functions?.invoke) throw new TypeError("A configured Supabase client is required.");
  const allowed = ROUTE_PARAMS[route];
  if (!allowed) throw new TypeError("Unsupported ZUNE API v1 route.");
  if (!params || typeof params !== "object" || Array.isArray(params) || Object.keys(params).some((key) => !allowed.includes(key))) {
    throw new TypeError("Invalid parameters for ZUNE API v1 route.");
  }
  const { data, error } = await supabase.functions.invoke("zune-api-gateway", { body: { route, params } });
  if (error) throw new Error(error.message || "ZUNE API request failed.");
  if (!data || data.ok !== true) throw new Error(data?.error?.message || "ZUNE API returned an invalid response.");
  return data.data;
}

export const getZuneApiHealth = (supabase) => requestZuneApi(supabase, "/v1/health");
export const getZuneApiMe = (supabase) => requestZuneApi(supabase, "/v1/me");
export const getZuneApiServices = (supabase) => requestZuneApi(supabase, "/v1/services");
export const getZuneCheckoutQuote = (supabase, params) => requestZuneApi(supabase, "/v1/checkout/quote", params);
export const getZuneSellerOverview = (supabase) => requestZuneApi(supabase, "/v1/seller/overview");
export const getZuneDriverQueue = (supabase) => requestZuneApi(supabase, "/v1/delivery/driver/queue");
export const getZuneSellerDeliveryQueue = (supabase) => requestZuneApi(supabase, "/v1/delivery/seller/queue");
export const getZuneBuyerDeliveryTracking = (supabase, deliveryId) => requestZuneApi(supabase, "/v1/delivery/buyer/tracking", { delivery_id: deliveryId });
export const getZuneAdminDeliveryTracking = (supabase, deliveryId) => requestZuneApi(supabase, "/v1/delivery/admin/tracking", { delivery_id: deliveryId });
