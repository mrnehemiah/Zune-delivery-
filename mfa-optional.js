// ZUNE Delivery: MFA/2FA has been disabled across ZUNE by product decision.
// Keep compatibility exports for existing imports; never challenge or enroll factors here.
export async function verifyOptionalMfa() {
  return { enabled: false, required: false };
}

export async function mountOptionalMfa(container) {
  if (!container) return;
  container.textContent = "2FA imeondolewa. Ingia kwa email na password pekee.";
}
