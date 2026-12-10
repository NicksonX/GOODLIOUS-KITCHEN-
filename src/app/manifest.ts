import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Lets phones add Goodlicious to the home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name}: food delivery & catering in ${site.city}`,
    short_name: site.name,
    description: site.tagline,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff8ee",
    theme_color: "#d42a1e",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
