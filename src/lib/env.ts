// NEXT_PUBLIC_* values must be read with literal property access so Next.js can inline them.
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};
