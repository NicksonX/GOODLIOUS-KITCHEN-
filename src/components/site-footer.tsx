"use client";

import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { whatsappLink } from "@/lib/utils";
import { Logo } from "./logo";

const cols = [
  {
    title: "Order",
    links: [
      ["/menu", "Full menu"],
      ["/menu#rice", "Rice dishes"],
      ["/menu#grills", "Grills & suya"],
      ["/track", "Track an order"],
    ],
  },
  {
    title: "Events",
    links: [
      ["/catering", "Catering"],
      ["/catering/book", "Book an event"],
      ["/catering#packages", "Packages & prices"],
      ["/account/bookings", "My bookings"],
    ],
  },
  {
    title: "Help",
    links: [
      ["/support", "Help centre"],
      ["/support/new", "Contact support"],
      ["/about", "About us"],
      ["/credits", "Photo credits"],
    ],
  },
];

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="wave-top mt-24 bg-green text-cream">
      <div className="wrap grid gap-12 pb-10 pt-16 lg:grid-cols-[1.3fr_2fr]">
        <div className="space-y-5">
          <Logo reverse />
          <p className="max-w-sm text-cream/75">{site.tagline}. Proper Nigerian food, cooked fresh in {site.city} and brought to your door or your event.</p>
          <ul className="space-y-2.5 text-sm text-cream/85">
            <li className="flex gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-gold" /> {site.kitchen.address}
            </li>
            <li className="flex gap-3">
              <Clock className="h-4 w-4 shrink-0 text-gold" /> {site.hours}
            </li>
            <li className="flex gap-3">
              <Phone className="h-4 w-4 shrink-0 text-gold" />
              <a href={site.phoneHref} className="hover:text-white hover:underline">
                {site.phone}
              </a>
            </li>
            <li className="flex gap-3">
              <Mail className="h-4 w-4 shrink-0 text-gold" />
              <a href={`mailto:${site.email}`} className="hover:text-white hover:underline">
                {site.email}
              </a>
            </li>
          </ul>
          <a
            href={whatsappLink(site.whatsapp, "Hi Goodlicious!")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-cream px-5 py-3 font-extrabold text-green transition hover:bg-white"
          >
            <MessageCircle className="h-5 w-5" /> Chat on WhatsApp
          </a>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-4 font-extrabold text-gold">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-cream/80 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-2 py-6 text-sm text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p className="flex gap-4">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/credits" className="hover:text-white">
              Credits
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
