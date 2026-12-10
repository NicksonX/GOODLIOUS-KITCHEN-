import type { MetadataRoute } from "next";
import { publicBaseUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private pages: accounts, the kitchen dashboard, people's orders and bookings.
        disallow: ["/admin", "/account", "/checkout", "/orders/", "/catering/bookings/", "/support/tickets/", "/api/", "/auth/"],
      },
    ],
    sitemap: `${publicBaseUrl()}/sitemap.xml`,
  };
}
