const SUPABASE_URL = "https://rpkogiieegqgxqbzwxwo.supabase.co";
const SUPABASE_KEY = "sb_publishable_2TEqZv-NBM9n5knU46ngqA_wqO3V1uf";
const MODULE_KEY = "delivery";
const SESSION_KEYS = ["zune-delivery-driver-auth","sb-rpkogiieegqgxqbzwxwo-auth-token"];

function readSession() {
  for (const key of SESSION_KEYS) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      if (value?.access_token) return { key, value };
    } catch (_) {}
  }
  return null;
}

async function refreshSession(entry) {
  const refreshToken = entry?.value?.refresh_token;
  if (!refreshToken) return null;
  const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store"
  });
  if (!response.ok) return null;
  const refreshed = await response.json();
  if (!refreshed?.access_token || !refreshed?.refresh_token) return null;
  const next = {
    ...entry.value,
    ...refreshed,
    expires_at: refreshed.expires_at ||
      (refreshed.expires_in ? Math.floor(Date.now() / 1000) + refreshed.expires_in : entry.value.expires_at)
  };
  try { localStorage.setItem(entry.key, JSON.stringify(next)); } catch (_) {}
  return { key: entry.key, value: next };
}

function showAccessScreen(heading, message, isFailure = false) {
  document.documentElement.innerHTML = `<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#071d17"><title>Huduma · ZUNE</title>
    <style>
      *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:22px;background:radial-gradient(ellipse at 50% 0%,#155b43,#061812 75%);color:#f5f8f6;font-family:Inter,system-ui,sans-serif}
      .card{width:min(100%,460px);padding:30px 24px;text-align:center;border:1px solid #ffffff25;border-radius:26px;background:linear-gradient(145deg,#ffffff16,#ffffff08);box-shadow:0 24px 70px #0008}
      .logo{width:54px;height:54px;margin:0 auto 14px;display:grid;place-items:center;border-radius:17px;background:linear-gradient(145deg,#f0d89b,#b98738);color:#163326;font-size:25px;font-weight:1000}
      .tag{display:inline-block;padding:8px 12px;border:1px solid #d7bd8050;border-radius:30px;color:#f1dca5;font-size:10px;font-weight:900;letter-spacing:1.4px}
      h1{font-size:clamp(23px,6vw,30px);margin:18px 0 10px}.desc{font-size:14px;line-height:1.8;color:#c3d5ca;margin:0 auto 12px}
      button{margin-top:18px;min-height:47px;padding:0 24px;border:0;border-radius:13px;background:linear-gradient(135deg,#e9d18f,#bd9147);color:#183326;font-weight:900;font-size:13px;cursor:pointer}
    </style></head><body><main class="card"><div class="logo">Z</div>
    <span class="tag">${isFailure ? "HUDUMA HAIJATHIBITISHWA" : "HUDUMA IMESIMAMISHWA"}</span>
    <h1>${heading}</h1><p class="desc">${message}</p>
    <p class="desc">${isFailure ? "Tafadhali hakikisha intaneti ipo kisha ujaribu tena." : "Huduma itafunguliwa tena baada ya Admin kuruhusu matumizi."}</p>
    <button type="button" onclick="location.reload()">↻ Jaribu tena</button></main></body>`;
  document.documentElement.style.visibility = "visible";
}

export async function enforceZuneServiceAccess() {
  document.documentElement.style.visibility = "hidden";
  let sessionEntry = readSession();
  let token = sessionEntry?.value?.access_token || null;
  let refreshed = false;
  let anonymousFallback = !token;

  // Avoid sending an already-expired token; refresh it before checking access.
  const expiresAt = Number(sessionEntry?.value?.expires_at || 0);
  if (token && expiresAt && expiresAt <= Math.floor(Date.now() / 1000) + 30) {
    const next = await refreshSession(sessionEntry).catch(() => null);
    if (next?.value?.access_token) {
      sessionEntry = next;
      token = next.value.access_token;
      refreshed = true;
    } else {
      token = null;
      anonymousFallback = true;
    }
  }

  // Verified Admin sessions may enter Delivery Admin View even if driver service is paused.
  if (token) {
    try {
      const adminResponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/zune_is_admin", {
        method: "POST", headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: "{}", cache: "no-store"
      });
      if (adminResponse.ok && await adminResponse.json() === true) {
        document.documentElement.style.visibility = "visible";
        return true;
      }
    } catch (_) {}
  }

  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
      if (token) headers.Authorization = "Bearer " + token;
      const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/zune_system_access_status", {
        method: "POST",
        headers,
        body: "{}",
        cache: "no-store",
        signal: controller.signal
      });

      if ((response.status === 401 || response.status === 403) && token) {
        if (sessionEntry?.value?.refresh_token && !refreshed) {
          refreshed = true;
          const next = await refreshSession(sessionEntry).catch(() => null);
          if (next?.value?.access_token) {
            sessionEntry = next;
            token = next.value.access_token;
            continue;
          }
        }
        // This RPC exposes only public service availability flags and grants anon EXECUTE.
        // Retry as anon rather than treating an expired user session as a service lock.
        token = null;
        anonymousFallback = true;
        continue;
      }

      if (!response.ok) {
        const error = new Error("Status check failed (" + response.status + ")");
        error.status = response.status;
        throw error;
      }

      const state = await response.json();
      if (typeof state?.[MODULE_KEY] !== "boolean") {
        throw new Error("Missing " + MODULE_KEY + " service status");
      }
      if (!state[MODULE_KEY]) {
        showAccessScreen(
          MODULE_KEY === "seller_dashboard" ? "Seller Dashboard imesitishwa kwa muda" : "ZUNE Delivery imesitishwa kwa muda",
          MODULE_KEY === "seller_dashboard"
            ? "Admin amesitisha huduma hii kwa muda. Taarifa zako hazijafutwa."
            : "Admin amesitisha huduma za madereva na ufuatiliaji wa delivery kwa muda."
        );
        return false;
      }
      document.documentElement.style.visibility = "visible";
      return true;
    } catch (error) {
      lastError = error;
      const status = error?.status;
      const retryable = error?.name === "AbortError" ||
        !Number.isFinite(status) || status === 408 || status === 429 || status >= 500;
      if (!retryable || attempt === 3) break;
      await new Promise(resolve => setTimeout(resolve, 700 * attempt));
    } finally {
      clearTimeout(timeout);
    }
  }

  console.error("ZUNE service access verification failed:", lastError);
  showAccessScreen(
    "Hatuwezi kuthibitisha hali ya huduma",
    "Kwa usalama, ufikiaji umezuiwa kwa sababu hali ya huduma haikuthibitishwa. Huduma haijazimwa na ujumbe huu pekee haumaanishi Admin ameisimamisha.",
    true
  );
  return false;
}
