"use client";

/**
 * Address search and "use my location" in the browser. Lookups go through our
 * own /api/places route (Google Places when the kitchen has a Google key, free
 * OpenStreetMap otherwise), so no key is ever exposed here.
 */

export type Place = { id: string; title: string; subtitle: string; line: string; lat: number | null; lng: number | null; googlePlaceId?: string };
export type AddressProvider = "google" | "osm";
type Near = { lat: number; lng: number } | null | undefined;

/** Which service answered last, for the "Powered by" line. */
export let lastProvider: AddressProvider = "osm";

/**
 * Google bills a typing session plus the final pick as one lookup when they
 * share a session token. A new token starts after each pick.
 */
let session = "";
function sessionToken(): string {
  if (!session) {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    session = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return session;
}

async function call<T>(params: Record<string, string | number | null | undefined>, signal?: AbortSignal): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v != null && v !== "") q.set(k, String(v));
  const res = await fetch(`/api/places?${q}`, { signal, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T & { provider?: AddressProvider; error?: string };
  if (data.provider) lastProvider = data.provider;
  if (!res.ok) throw new Error(data.error ?? "Address search is busy. Try again in a moment.");
  return data;
}

/** Suggestions while typing. */
export async function searchPlaces(query: string, near?: Near, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  return (await call<{ places: Place[] }>({ action: "suggest", q, lat: near?.lat, lng: near?.lng, session: sessionToken() }, signal)).places;
}

/** A search the customer asked for (Enter, or tapping "Search for …"). */
export async function searchPlacesNow(query: string, near?: Near, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  return (await call<{ places: Place[] }>({ action: "search", q, lat: near?.lat, lng: near?.lng, session: sessionToken() }, signal)).places;
}

/** Google suggestions don't carry coordinates; fetch them when one is picked. */
export async function resolvePlace(place: Place): Promise<Place> {
  if (place.lat != null || !place.googlePlaceId) return place;
  try {
    const { place: full } = await call<{ place: Place | null }>({ action: "details", id: place.googlePlaceId, session: sessionToken() });
    return full ? { ...full, title: place.title, subtitle: place.subtitle } : place;
  } finally {
    session = "";
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<Place | null> {
  try {
    return (await call<{ place: Place | null }>({ action: "reverse", lat, lng })).place;
  } catch {
    return null;
  }
}

export type GpsResult = { ok: true; lat: number; lng: number; accuracy: number } | { ok: false; reason: string; code: "unsupported" | "insecure" | "denied" | "unavailable" | "timeout" };

function platformHint(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  if (/Macintosh|Mac OS X/.test(ua) && !/iPhone|iPad/.test(ua)) return " On a Mac, check System Settings → Privacy & Security → Location Services is on for your browser.";
  if (/Windows/.test(ua)) return " On Windows, check Settings → Privacy & security → Location is on.";
  if (/Android/.test(ua)) return " Check that Location is switched on in your phone's quick settings.";
  if (/iPhone|iPad/.test(ua)) return " Check Settings → Privacy & Security → Location Services is on for your browser.";
  return "";
}

function once(highAccuracy: boolean, timeout: number): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: highAccuracy, timeout, maximumAge: highAccuracy ? 30_000 : 600_000 }),
  );
}

/**
 * Ask the browser where the user is. Tries precise GPS first, then falls back
 * to the quicker network (Wi-Fi) position, which is what most laptops use.
 */
export async function getCurrentPosition(): Promise<GpsResult> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return { ok: false, code: "unsupported", reason: "This browser can't share your location. Type your address instead." };
  }
  if (!window.isSecureContext) {
    return { ok: false, code: "insecure", reason: "Location only works on a secure (https) page. Type your address instead." };
  }
  let lastErr: GeolocationPositionError | null = null;
  for (const [high, timeout] of [
    [true, 10_000],
    [false, 12_000],
  ] as const) {
    try {
      const pos = await once(high, timeout);
      return { ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
    } catch (e) {
      lastErr = e as GeolocationPositionError;
      if (lastErr.code === lastErr.PERMISSION_DENIED) break;
    }
  }
  if (lastErr?.code === lastErr?.PERMISSION_DENIED) {
    return { ok: false, code: "denied", reason: "Location is blocked for this site. Tap the icon in the address bar to allow it, or type your address." };
  }
  if (lastErr?.code === lastErr?.TIMEOUT) {
    return { ok: false, code: "timeout", reason: `Finding you took too long.${platformHint()} Or type your address.` };
  }
  return { ok: false, code: "unavailable", reason: `Your device couldn't work out where you are.${platformHint()} Or type your address.` };
}

/** Plain-language accuracy, e.g. "about 20 m". */
export function describeAccuracy(m: number): string {
  if (m < 1000) return `about ${Math.max(5, Math.round(m / 5) * 5)} m`;
  return `about ${Math.round(m / 100) / 10} km`;
}
