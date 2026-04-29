export async function sha256Hex(input: string): Promise<string> {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.subtle !== undefined) {
    const bytes = new TextEncoder().encode(input);
    const digest = await cryptoApi.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  const nodeCrypto = await import("crypto");
  return nodeCrypto.createHash("sha256").update(input).digest("hex");
}

export function createCardId(): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return `card_${random.replaceAll("-", "")}`;
}
