"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { MenuOverrides } from "@/lib/pricing";

export type ViewerSummary = { name: string; role: "customer" | "owner"; email: string; phone: string; addresses: Array<{ id: string; label: string; line: string; landmark?: string; lat: number | null; lng: number | null }> } | null;

type Ctx = { overrides: MenuOverrides; accepting: boolean; announcement: string; viewer: ViewerSummary };

const AppContext = createContext<Ctx>({ overrides: {}, accepting: true, announcement: "", viewer: null });

export function AppProvider({ value, children }: { value: Ctx; children: ReactNode }) {
  // Tells the CSS safety net in globals.css that animations are running.
  useEffect(() => document.documentElement.classList.add("js-ready"), []);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  return useContext(AppContext);
}
