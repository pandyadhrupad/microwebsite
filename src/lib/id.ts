/**
 * Generates a short collision-resistant identifier that works in both secure
 * contexts (HTTPS / localhost) and non-HTTPS LAN origins (e.g. http://192.168.x.x)
 * where `crypto.randomUUID` is unavailable.
 */
export function generateId(prefix?: string): string {
  let token = "";

  const cryptoObj =
    typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    token = cryptoObj.randomUUID().replace(/-/g, "").slice(0, 10);
  } else if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    const bytes = new Uint8Array(6);
    cryptoObj.getRandomValues(bytes);
    token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  } else {
    const timePart = Date.now().toString(36);
    const randomPart = Math.random().toString(36).slice(2, 8);
    token = `${timePart}${randomPart}`.slice(0, 12);
  }

  return prefix ? `${prefix}-${token}` : token;
}
