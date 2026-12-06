/**
 * ZUNE API v1 client helper.
 * Pass this repository's existing authenticated Supabase client.
 * The caller's signed-in access token is forwarded by supabase.functions.invoke.
 */
const ALLOWED_ROUTES = new Set(["/v1/health", "/v1/me", "/v1/services"]);

export async function requestZuneApi(supabase, route) {
  if (!supabase?.functions?.invoke) {
    throw new TypeError("A configured Supabase client is required.");
  }
  if (!ALLOWED_ROUTES.has(route)) {
    throw new TypeError("Unsupported ZUNE API v1 route.");
  }

  const { data, error } = await supabase.functions.invoke("zune-api-gateway", {
    body: { route },
  });

  if (error) {
    throw new Error(error.message || "ZUNE API request failed.");
  }
  if (!data || data.ok !== true) {
    const message = data?.error?.message || "ZUNE API returned an invalid response.";
    throw new Error(message);
  }
  return data.data;
}

export const getZuneApiHealth = (supabase) => requestZuneApi(supabase, "/v1/health");
export const getZuneApiMe = (supabase) => requestZuneApi(supabase, "/v1/me");
export const getZuneApiServices = (supabase) => requestZuneApi(supabase, "/v1/services");
