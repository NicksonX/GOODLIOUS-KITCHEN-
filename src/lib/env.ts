// NEXT_PUBLIC_* values must be read with literal property access so Next.js can inline them.
export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
};

/**
 * The public address of the site, for links that are built on the server
 * (sitemap, robots.txt). Falls back to the Vercel production domain so a
 * missing setting never bakes "localhost" into a deployed sitemap.
 */
export function publicBaseUrl(): string {
  const explicit = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return env.siteUrl;
}
