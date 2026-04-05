/**
 * Compute a SHA-256 hex hash.
 * Uses WebCrypto when available (HTTPS), falls back to a simple
 * deterministic hash for non-secure contexts (HTTP dev over LAN).
 */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);

  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest(
      "SHA-256",
      data.buffer as ArrayBuffer,
    );
    const arr = Array.from(new Uint8Array(buf));
    return arr.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  // Fallback: FNV-1a-based hash padded to 64 hex chars.
  // Not cryptographically secure — only for dev over HTTP.
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (const byte of data) {
    h1 = Math.imul(h1 ^ byte, 2654435761);
    h2 = Math.imul(h2 ^ byte, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex =
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (h1 >>> 0).toString(16).padStart(8, "0");
  return hex.repeat(4);
}

/** Compute a 0x-prefixed hash suitable for nameHash fields. */
export async function computeNameHash(name: string): Promise<string> {
  return "0x" + (await sha256Hex(name));
}

/** Compute a 0x-prefixed commitment hash for appraisal blind commits. */
export async function computeCommitmentHash(
  price: number,
  minHolders: number,
  salt: string,
): Promise<string> {
  return "0x" + (await sha256Hex(`${price}|${minHolders}|${salt}`));
}
