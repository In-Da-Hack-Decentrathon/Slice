/** Convert a Uint8Array (or number[]) to a `0x`-prefixed hex string. */
export function hexFromU8Array(arr: number[] | Uint8Array): string {
  return "0x" + Buffer.from(arr).toString("hex");
}

/** Convert a `0x`-prefixed (or bare) hex string to a Buffer. */
export function hexToBytes(hex: string): Buffer {
  return Buffer.from(hex.replace(/^0x/, ""), "hex");
}
