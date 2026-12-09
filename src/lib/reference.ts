import { randomBytes } from "node:crypto";

// Crockford-style alphabet: no I, L, O or U, so codes are easy to read out on the phone.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Random, non-sequential reference such as GL-7K3QX9 (30 bits of entropy). */
export function createReference(prefix: "GL" | "EV" | "SP" = "GL", length = 6): string {
  const bytes = randomBytes(length);
  let body = "";
  for (const byte of bytes) body += ALPHABET[byte & 31];
  return `${prefix}-${body}`;
}

/** Accepts "gl 7k3-qx9", "GL7K3QX9" etc. Returns the canonical form or null. */
export function normalizeReference(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const m = raw.match(/^(GL|EV|SP)?([0-9A-Z]{6,8})$/);
  if (!m) return null;
  const body = m[2].replace(/O/g, "0").replace(/[IL]/g, "1");
  return `${m[1] ?? "GL"}-${body}`;
}
