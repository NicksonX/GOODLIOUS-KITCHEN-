/** Only follow same-site paths after sign-in, never another domain. */
export function safeNext(next: unknown, fallback: string): string {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : fallback;
}
