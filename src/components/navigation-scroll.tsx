"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { ui } from "@/lib/client-store";

/**
 * Start every new page at the top.
 *
 * Next.js scrolls to the top only once the new page has finished loading. In
 * between, the short loading skeleton shrinks the page and the phone stays
 * where it was, which on a long page is the footer. On a slow connection
 * people saw the footer of the next page and had to scroll up. This moves to
 * the top the moment the address changes.
 *
 * Back and forward are left alone so the browser can put you back where you
 * were. Links to a section (/menu#rice) are left to the page.
 */
export function NavigationScroll() {
  const pathname = usePathname();
  const fromHistory = useRef(false);
  const previous = useRef(pathname);

  useEffect(() => {
    const onPop = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    // A dish, cart or search sheet left open (e.g. by the phone's Back button)
    // must not sit on top of the page we just moved to.
    ui.closeSheets();
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
