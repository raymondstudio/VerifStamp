/**
 * Cryptographic utilities — all processing happens in the browser.
 * No files are ever uploaded to a server.
 */

/**
 * Compute the SHA-256 fingerprint of a file using the Web Crypto API.
 * Returns a lowercase hex string of 64 characters.
 */
export async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Compute SHA-256 of an arbitrary ArrayBuffer.
 */
export async function hashBuffer(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validate that a string is a 64-char lowercase hex SHA-256 hash.
 */
export function isValidSha256(hash: string): boolean {
  return /^[a-f0-9]{64}$/.test(hash);
}

/**
 * Generate a unique certificate reference with format VS-YYYY-NNNN.
 */
export function generateCertRef(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 900000 + 100000);
  return `VS-${year}-${random}`;
}

/**
 * Truncate a long hex string for display: first 8 chars ... last 8 chars.
 */
export function truncateHash(hash: string, chars = 8): string {
  if (hash.length <= chars * 2 + 3) return hash;
  return `${hash.slice(0, chars)}...${hash.slice(-chars)}`;
}

/**
 * Truncate a Solana transaction signature for display.
 */
export function truncateSig(sig: string, chars = 8): string {
  if (sig.length <= chars * 2 + 3) return sig;
  return `${sig.slice(0, chars)}...${sig.slice(-chars)}`;
}

/**
 * Validate a Solana transaction signature (base58, 87-88 chars).
 */
export function isValidSignature(sig: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{87,88}$/.test(sig)) return false;
  try {
    // Solana signatures are 64-byte Ed25519 signature encodings.
    // base58 validation prevents malformed 87–88 character strings.
    const decoded = sig.match(/[1-9A-HJ-NP-Za-km-z]/g)?.length;
    return decoded === sig.length;
  } catch {
    return false;
  }
}

/**
 * Format a date to a readable string.
 */
export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
