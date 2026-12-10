import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { ChatWidget } from "@/components/chat-widget";
import { Overlays } from "@/components/overlays";
import { AppProvider } from "@/components/providers";
import { MobileTabBar, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { site } from "@/config/site";
import { env } from "@/lib/env";
import { getUser } from "@/lib/session";
import { getSettings } from "@/lib/db/repo/settings";
import "./globals.css";
import { NavigationScroll } from "@/components/navigation-scroll";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["SOFT", "WONK", "opsz"], style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${site.name}: Nigerian food delivery & event catering in ${site.city}`, template: `%s · ${site.name}` },
  description: "Order jollof, fried rice, suya, egusi and more for delivery, or book Goodlicious to cater your wedding, assembly or office event.",
  applicationName: site.name,
  openGraph: { type: "website", siteName: site.name, locale: "en_NG" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#FFF8EE",
  colorScheme: "light",
  viewportFit: "cover",
};

/**
 * Shown instead of a blank 500 when the deployment cannot load its settings or
 * the visitor's session. Most often the host is missing DATABASE_URL (or it
 * points at the direct Supabase host, which is IPv6-only).
 */
function SetupScreen({ error }: { error: string }) {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
  const hasDatabaseUrl = Boolean(
    process.env.DATABASE_URL ||
      process.env.POSTGRES_PRISMA_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_URL_NON_POOLING,
  );
  const hasSessionSecret = Boolean(process.env.SESSION_SECRET);
  const clean = error.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://…").slice(0, 600);
  return (
    <div className="wrap max-w-3xl py-16">
      <p className="text-xs font-extrabold uppercase tracking-wide text-red-700">Deployment check</p>
      <h1 className="display mt-2 text-4xl">The kitchen can’t reach its database yet.</h1>
      <p className="mt-3 text-muted">
        The site is deployed, but a setting is missing or the database refused the connection. This page replaces the blank
        server error so you can see exactly what to fix.
      </p>
      <pre className="mt-6 overflow-x-auto whitespace-pre-wrap break-words rounded-2xl bg-red-soft p-4 text-sm font-semibold text-red-700">{clean}</pre>
      <ul className="mt-6 space-y-3 text-sm">
        <li className="flex gap-2">
          <span className={hasDatabaseUrl ? "text-green-600" : "text-red-700"}>{hasDatabaseUrl ? "✓" : "✗"}</span>
          <span>
            <strong>DATABASE_URL</strong> on this environment. Use the Supabase <em>pooler</em> host
            (<code>aws-0-&lt;region&gt;.pooler.supabase.com</code>), port 5432 or 6543, ending in
            <code> ?sslmode=require</code>. Percent-encode <code>@ # : /</code> in the password.
          </span>
        </li>
        <li className="flex gap-2">
          <span className={hasSessionSecret ? "text-green-600" : "text-red-700"}>{hasSessionSecret ? "✓" : "✗"}</span>
          <span>
            <strong>SESSION_SECRET</strong> (32+ random characters). Required in production.
          </span>
        </li>
        <li className="flex gap-2">
          <span>↗</span>
          <span>
            Full status: <a className="font-bold text-red underline" href="/api/health">/api/health</a>. Variables are set
            per environment: check <strong>Production</strong> and <strong>Preview</strong> separately, then redeploy.
          </span>
        </li>
      </ul>
      <p className="mt-8 text-xs text-muted">Build {commit ?? "local dev"}</p>
    </div>
  );
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user: Awaited<ReturnType<typeof getUser>> = null;
  let settings: Awaited<ReturnType<typeof getSettings>>;
  let setupError: string | null = null;
  try {
    [user, settings] = await Promise.all([getUser(), getSettings()]);
  } catch (error) {
    const cause = (error as { cause?: { message?: string } }).cause;
    setupError = [error instanceof Error ? error.message : String(error), cause?.message].filter(Boolean).join("\n");
    // The page below only needs the error; use placeholder settings so the rest
    // of the component can compile.
    settings = { acceptingOrders: true, announcement: "", menu: {} };
  }
  if (setupError) {
    return (
      <html lang="en-NG" className={`${jakarta.variable} ${fraunces.variable}`}>
        <body className="flex min-h-dvh flex-col bg-cream">
          <SetupScreen error={setupError} />
        </body>
      </html>
    );
  }
  const viewer = user
    ? { name: user.name, role: user.role, email: user.email, phone: user.phone, addresses: user.addresses }
    : null;
  return (
    <html lang="en-NG" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <AppProvider value={{ overrides: settings.menu, accepting: settings.acceptingOrders, announcement: settings.announcement, viewer }}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">
            Skip to content
          </a>
          <div className="contents print:hidden">
            <SiteHeader />
          </div>
          <main id="main" className="flex-1">
            {children}
          </main>
          <div className="contents print:hidden">
            <SiteFooter />
            <MobileTabBar />
            <ChatWidget />
          </div>
          <Overlays />
          <NavigationScroll />
        </AppProvider>
      </body>
    </html>
  );
}
