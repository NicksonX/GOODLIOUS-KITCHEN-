"use client";

import { useSyncExternalStore } from "react";
import { lineKey, type Choices } from "@/lib/pricing";

/** Tiny persisted store for client state (cart, chosen location, UI). */
function createStore<T>(key: string | null, initial: T) {
  let state = initial;
  let hydrated = false;
  const listeners = new Set<() => void>();

  function hydrate() {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    if (!key) return;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) state = { ...initial, ...JSON.parse(raw) };
    } catch {
      // Private mode or blocked storage: start empty.
    }
  }

  return {
    get: () => {
      hydrate();
      return state;
    },
    getServer: () => initial,
    set(next: T | ((s: T) => T)) {
      hydrate();
      state = typeof next === "function" ? (next as (s: T) => T)(state) : next;
      if (key) {
        try {
          window.localStorage.setItem(key, JSON.stringify(state));
        } catch {
          // ignore
        }
      }
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (key && e.key === key) {
          hydrated = false;
          hydrate();
          l();
        }
      };
      if (key) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        if (key) window.removeEventListener("storage", onStorage);
      };
    },
  };
}

/* ------------------------------- Cart ------------------------------- */

export type CartLine = { key: string; itemId: string; qty: number; choices: Choices; note?: string };
type CartState = { lines: CartLine[]; bump: number };

export const cartStore = createStore<CartState>("gl_cart_v1", { lines: [], bump: 0 });

export function useCart() {
  return useSyncExternalStore(cartStore.subscribe, cartStore.get, cartStore.getServer);
}

export const cart = {
  add(itemId: string, qty: number, choices: Choices, note?: string) {
    const key = lineKey({ itemId, choices, note });
    cartStore.set((s) => {
      const existing = s.lines.find((l) => l.key === key);
      const lines = existing
        ? s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l))
        : [...s.lines, { key, itemId, qty, choices, note }];
      return { lines, bump: s.bump + 1 };
    });
  },
  setQty(key: string, qty: number) {
    cartStore.set((s) => ({
      ...s,
      lines: qty <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l)),
    }));
  },
  /** Change the quantity of the simplest line for an item (used by + / − on cards). */
  stepItem(itemId: string, delta: number, defaults: Choices) {
    const s = cartStore.get();
    const line = [...s.lines].reverse().find((l) => l.itemId === itemId);
    if (delta > 0 && !line) return cart.add(itemId, 1, defaults);
    if (line) {
      cartStore.set((st) => ({
        lines: line.qty + delta <= 0 ? st.lines.filter((l) => l.key !== line.key) : st.lines.map((l) => (l.key === line.key ? { ...l, qty: Math.min(50, l.qty + delta) } : l)),
        bump: delta > 0 ? st.bump + 1 : st.bump,
      }));
    }
  },
  clear() {
    cartStore.set({ lines: [], bump: 0 });
  },
};

export function useItemQty(itemId: string): number {
  const { lines } = useCart();
  return lines.filter((l) => l.itemId === itemId).reduce((s, l) => s + l.qty, 0);
}

/* ----------------------------- Location ----------------------------- */

export type SavedLocation = { line: string; landmark?: string; lat: number | null; lng: number | null; label?: string; source?: "gps" | "search" | "saved" | "typed" };
type LocationState = { current: SavedLocation | null; recent: SavedLocation[] };

export const locationStore = createStore<LocationState>("gl_location_v2", { current: null, recent: [] });

export function useLocation() {
  return useSyncExternalStore(locationStore.subscribe, locationStore.get, locationStore.getServer);
}

export function setLocation(loc: SavedLocation) {
  // Text typed without picking a place has no position: it can't price a
  // delivery, so it never becomes the saved location or a "Recent" entry.
  if (loc.lat == null || loc.lng == null) return;
  locationStore.set((s) => ({
    current: loc,
    recent: [loc, ...s.recent.filter((r) => r.line !== loc.line && r.lat != null)].slice(0, 5),
  }));
}

/* -------------------------------- UI -------------------------------- */

type UIState = { cartOpen: boolean; locationOpen: boolean; searchOpen: boolean; chatOpen: boolean; itemId: string | null };
export const uiStore = createStore<UIState>(null, { cartOpen: false, locationOpen: false, searchOpen: false, chatOpen: false, itemId: null });

export function useUI() {
  return useSyncExternalStore(uiStore.subscribe, uiStore.get, uiStore.getServer);
}

export const ui = {
  openCart: () => uiStore.set((s) => ({ ...s, cartOpen: true })),
  closeCart: () => uiStore.set((s) => ({ ...s, cartOpen: false })),
  openLocation: () => uiStore.set((s) => ({ ...s, locationOpen: true })),
  closeLocation: () => uiStore.set((s) => ({ ...s, locationOpen: false })),
  openSearch: () => uiStore.set((s) => ({ ...s, searchOpen: true })),
  closeSearch: () => uiStore.set((s) => ({ ...s, searchOpen: false })),
  openChat: () => uiStore.set((s) => ({ ...s, chatOpen: true })),
  closeChat: () => uiStore.set((s) => ({ ...s, chatOpen: false })),
  openItem: (itemId: string) => uiStore.set((s) => ({ ...s, itemId })),
  closeItem: () => uiStore.set((s) => ({ ...s, itemId: null })),
  /** Close every sheet that belongs to one page (the help chat stays open). */
  closeSheets: () =>
    uiStore.set((s) =>
      s.cartOpen || s.locationOpen || s.searchOpen || s.itemId ? { ...s, cartOpen: false, locationOpen: false, searchOpen: false, itemId: null } : s,
    ),
};

/* ------------------------------- Toasts ------------------------------ */

export type Toast = { id: number; title: string; body?: string; tone?: "good" | "bad" | "info"; photo?: string };
const toastStore = createStore<{ items: Toast[] }>(null, { items: [] });
let toastId = 0;

export function useToasts() {
  return useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getServer);
}

export function toast(t: Omit<Toast, "id">) {
  const id = ++toastId;
  toastStore.set((s) => ({ items: [...s.items.slice(-2), { ...t, id }] }));
  window.setTimeout(() => toastStore.set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 3200);
}

export function dismissToast(id: number) {
  toastStore.set((s) => ({ items: s.items.filter((x) => x.id !== id) }));
}
