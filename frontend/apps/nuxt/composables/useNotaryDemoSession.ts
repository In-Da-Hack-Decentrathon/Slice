/**
 * Bridges IdP `notary` role (sessionStorage) to sandbox httpOnly demo cookies the Nitro
 * notary API expects. Replace with real server session when BE lands.
 */
export function pickDemoNotarySlot(identityId: string): string {
  let h = 0;
  for (let i = 0; i < identityId.length; i += 1) {
    h = (h * 31 + identityId.charCodeAt(i)) >>> 0;
  }
  const slot = (h % 4) + 1;
  return `n${slot}`;
}

export async function syncNotaryDemoCookies(identityId: string, roles: string[]) {
  if (!roles.includes("notary")) return;
  const notaryId = pickDemoNotarySlot(identityId);
  await $fetch("/api/notary/demo/session", {
    method: "POST",
    body: { role: "notary", notaryId },
  });
}

export async function clearNotaryDemoCookies() {
  await $fetch("/api/notary/demo/session", {
    method: "POST",
    body: { role: "clear" },
  });
}
