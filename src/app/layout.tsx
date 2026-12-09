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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([getUser(), getSettings()]);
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
        </AppProvider>
      </body>
    </html>
  );
}
