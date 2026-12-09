import {
  cateringById,
  cateringPackages,
  menuById,
  optionGroups,
  serviceById,
  type MenuItem,
} from "@/config/catalog";
import { site } from "@/config/site";

/** Owner overrides from /admin/menu. */
export type MenuOverrides = Record<string, { priceKobo?: number; available?: boolean }>;

export type Choices = Record<string, Record<string, number>>;

export type CartLineInput = { itemId: string; qty: number; choices: Choices; note?: string };

export type PricedOption = { groupId: string; groupTitle: string; choiceId: string; label: string; qty: number; priceKobo: number };

export type PricedLine = {
  itemId: string;
  name: string;
  photo: string;
  qty: number;
  unitKobo: number;
  lineKobo: number;
  options: PricedOption[];
  note?: string;
};

export function basePrice(item: MenuItem, overrides?: MenuOverrides): number {
  return overrides?.[item.id]?.priceKobo ?? item.priceKobo;
}

export function isAvailable(itemId: string, overrides?: MenuOverrides): boolean {
  return overrides?.[itemId]?.available !== false;
}

/** Fill in required single-choice groups with their first option. */
export function defaultChoices(item: MenuItem): Choices {
  const out: Choices = {};
  for (const gid of item.groups) {
    const g = optionGroups[gid];
    if (g?.type === "single" && g.required) out[gid] = { [g.choices[0].id]: 1 };
  }
  return out;
}

export function missingRequired(item: MenuItem, choices: Choices): string[] {
  return item.groups
    .map((gid) => optionGroups[gid])
    .filter((g) => g?.required && !Object.values(choices[g.id] ?? {}).some((n) => n > 0))
    .map((g) => g.title);
}

/**
 * Prices one cart line from the catalogue. Unknown items, groups or choices
 * are dropped, quantities are clamped, so a tampered cart can't change prices.
 */
export function priceLine(input: CartLineInput, overrides?: MenuOverrides): PricedLine | null {
  const item = menuById[input.itemId];
  if (!item) return null;
  const qty = clampInt(input.qty, 1, 50);
  const options: PricedOption[] = [];
  for (const gid of item.groups) {
    const g = optionGroups[gid];
    const picked = input.choices?.[gid] ?? {};
    for (const c of g.choices) {
      const n = picked[c.id];
      if (!n) continue;
      const q = g.type === "single" ? 1 : clampInt(n, 0, g.maxEach ?? 5);
      if (q > 0) options.push({ groupId: g.id, groupTitle: g.title, choiceId: c.id, label: c.label, qty: q, priceKobo: c.priceKobo });
      if (g.type === "single") break;
    }
  }
  const unitKobo = basePrice(item, overrides) + options.reduce((s, o) => s + o.priceKobo * o.qty, 0);
  return {
    itemId: item.id,
    name: item.name,
    photo: item.photo,
    qty,
    unitKobo,
    lineKobo: unitKobo * qty,
    options,
    note: input.note?.slice(0, 200) || undefined,
  };
}

export function optionSummary(options: PricedOption[]): string {
  return options.map((o) => (o.qty > 1 ? `${o.label} ×${o.qty}` : o.label)).join(", ");
}

export function lineKey(input: { itemId: string; choices: Choices; note?: string }): string {
  const parts = Object.keys(input.choices)
    .sort()
    .map((g) =>
      `${g}:${Object.entries(input.choices[g])
        .filter(([, n]) => n > 0)
        .sort()
        .map(([c, n]) => `${c}${n}`)
        .join("+")}`,
    );
  return `${input.itemId}|${parts.join("|")}|${input.note ?? ""}`;
}

/* ----------------------------- Delivery ----------------------------- */

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  // Roads are not straight lines: add 30% for a fairer estimate.
  return 2 * R * Math.asin(Math.sqrt(s)) * 1.3;
}

export type DeliveryQuote =
  | { ok: true; km: number; feeKobo: number; etaMins: number }
  | { ok: false; km: number; reason: string };

export function deliveryQuote(to: { lat: number; lng: number } | null, subtotalKobo = 0): DeliveryQuote | null {
  if (!to) return null;
  const d = site.delivery;
  const km = Math.round(distanceKm(site.kitchen, to) * 10) / 10;
  if (km > d.maxKm) return { ok: false, km, reason: `We only deliver in ${site.city} for now. That address is about ${km < 100 ? Math.round(km) : Math.round(km / 10) * 10} km from our kitchen.` };
  let fee = Math.round((d.baseKobo + d.perKmKobo * km) / 5000) * 5000; // round to ₦50
  fee = Math.min(d.maxKobo, Math.max(d.minKobo, fee));
  if (d.freeOverKobo && subtotalKobo >= d.freeOverKobo) fee = 0;
  const etaMins = site.prepMinutes + Math.round(km * 3.2);
  return { ok: true, km, feeKobo: fee, etaMins };
}

/* ----------------------------- Catering ----------------------------- */

export type CateringSelection = { itemId: string; qty: number };
export type ServiceSelection = { id: string; qty: number };

export type CateringEstimate = {
  lines: Array<{ id: string; name: string; photo: string; basis: string; qty: number; unitKobo: number; lineKobo: number }>;
  serviceLines: Array<{ id: string; label: string; qty: number; unitKobo: number; lineKobo: number }>;
  packageLine: { id: string; name: string; guests: number; unitKobo: number; lineKobo: number } | null;
  foodKobo: number;
  servicesKobo: number;
  totalKobo: number;
  perGuestKobo: number;
};

export function cateringEstimate(input: {
  guests: number;
  packageId?: string | null;
  items: CateringSelection[];
  services: ServiceSelection[];
}): CateringEstimate {
  const guests = clampInt(input.guests, 0, 5000);
  const pkg = input.packageId ? cateringPackages.find((p) => p.id === input.packageId) ?? null : null;
  const packageLine = pkg
    ? { id: pkg.id, name: `${pkg.name} package`, guests, unitKobo: pkg.perGuestKobo, lineKobo: pkg.perGuestKobo * guests }
    : null;

  const lines = input.items
    .map((sel) => {
      const it = cateringById[sel.itemId];
      if (!it) return null;
      const qty = clampInt(sel.qty, 0, 5000);
      if (qty === 0) return null;
      return { id: it.id, name: it.name, photo: it.photo, basis: it.basis, qty, unitKobo: it.priceKobo, lineKobo: it.priceKobo * qty };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const serviceLines = input.services
    .map((sel) => {
      const s = serviceById[sel.id];
      if (!s) return null;
      const qty = s.basis === "flat" ? 1 : s.basis === "per_guest" ? guests : clampInt(sel.qty, 1, 200);
      return { id: s.id, label: s.label, qty, unitKobo: s.priceKobo, lineKobo: s.priceKobo * qty };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const foodKobo = (packageLine?.lineKobo ?? 0) + lines.reduce((s, l) => s + l.lineKobo, 0);
  const servicesKobo = serviceLines.reduce((s, l) => s + l.lineKobo, 0);
  const totalKobo = foodKobo + servicesKobo;
  return {
    lines,
    serviceLines,
    packageLine,
    foodKobo,
    servicesKobo,
    totalKobo,
    perGuestKobo: guests > 0 ? Math.round(totalKobo / guests) : 0,
  };
}

export function suggestedStaff(guests: number): number {
  return Math.max(1, Math.ceil(guests / (serviceById.staff.perGuests ?? 25)));
}

function clampInt(n: unknown, min: number, max: number): number {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}
