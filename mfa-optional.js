// Optional TOTP MFA for non-admin ZUNE accounts. No verified factor = normal sign-in.
export async function verifyOptionalMfa(supabase) {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  const factor = (data?.totp || []).find(item => item.status === "verified");
  if (!factor) return { enabled: false };
  const level = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level.error) throw level.error;
  if (level.data?.currentLevel === "aal2") return { enabled: true };
  const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
  if (challenge.error) throw challenge.error;
  const code = window.prompt("2FA imewashwa. Ingiza msimbo wa tarakimu 6 kutoka Authenticator:");
  if (!code) {
    await supabase.auth.signOut({ scope: "local" });
    throw new Error("Uthibitishaji wa 2FA umeghairiwa. Ingia tena ili kuendelea.");
  }
  const verified = await supabase.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data.id, code: String(code).trim() });
  if (verified.error) throw verified.error;
  const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal.error) throw aal.error;
  if (aal.data?.currentLevel !== "aal2") throw new Error("2FA haijathibitishwa kikamilifu. Jaribu tena.");
  return { enabled: true };
}

export async function mountOptionalMfa(container, supabase) {
  if (!container) return;
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const render = async () => {
    container.textContent = "Inakagua hali ya 2FA...";
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) throw error;
    const factors = (data?.totp || []).filter(item => item.status === "verified");
    container.innerHTML = factors.length
      ? '<p><b>2FA imewashwa</b> — utaombwa msimbo unapowasha session mpya.</p><button type="button" data-mfa-disable>Zima 2FA</button>'
      : '<p>2FA ni hiari. Washa Authenticator kuongeza ulinzi wa akaunti yako.</p><button type="button" data-mfa-enable>Washa 2FA</button>';
    container.querySelector("[data-mfa-enable]")?.addEventListener("click", enroll);
    container.querySelector("[data-mfa-disable]")?.addEventListener("click", () => disable(factors[0]));
  };
  async function enroll() {
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "ZUNE Authenticator" });
      if (error) throw error;
      const challenge = await supabase.auth.mfa.challenge({ factorId: data.id });
      if (challenge.error) throw challenge.error;
      container.innerHTML = '<h3>Unganisha Authenticator</h3><img alt="QR ya 2FA" style="display:block;width:min(220px,100%);background:#fff;padding:8px;margin:12px auto" src="' + escape(data.totp.qr_code) + '"><p>Au tumia secret key hii:</p><code style="overflow-wrap:anywhere">' + escape(data.totp.secret) + '</code><label style="display:block;margin:12px 0">Msimbo wa tarakimu 6<input data-mfa-code inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><button type="button" data-mfa-confirm>Thibitisha na kuwasha</button><button type="button" data-mfa-cancel>Ghairi</button>';
      container.querySelector("[data-mfa-cancel]").onclick = async () => { await supabase.auth.mfa.unenroll({ factorId: data.id }); await render(); };
      container.querySelector("[data-mfa-confirm]").onclick = async () => {
        const code = container.querySelector("[data-mfa-code]").value.trim();
        if (!/^\\d{6}$/.test(code)) { alert("Ingiza msimbo sahihi wa tarakimu 6."); return; }
        const result = await supabase.auth.mfa.verify({ factorId: data.id, challengeId: challenge.data.id, code });
        if (result.error) { alert(result.error.message); return; }
        await render();
      };
    } catch (error) { container.textContent = error.message || "Imeshindikana kuwasha 2FA."; }
  }
  async function disable(factor) {
    try {
      const level = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level.error) throw level.error;
      if (level.data?.currentLevel !== "aal2") {
        const challenge = await supabase.auth.mfa.challenge({ factorId: factor.id });
        if (challenge.error) throw challenge.error;
        const code = window.prompt("Thibitisha kwa msimbo wa Authenticator kabla ya kuzima 2FA:");
        if (!code) return;
        const result = await supabase.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data.id, code: String(code).trim() });
        if (result.error) throw result.error;
      }
      if (!window.confirm("Una uhakika unataka kuzima 2FA?")) return;
      const result = await supabase.auth.mfa.unenroll({ factorId: factor.id });
      if (result.error) throw result.error;
      await render();
    } catch (error) { alert(error.message || "Imeshindikana kuzima 2FA."); }
  }
  try { await render(); } catch (error) { container.textContent = error.message || "Hali ya 2FA haipatikani."; }
}
