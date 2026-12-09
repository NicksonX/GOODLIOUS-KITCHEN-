import "server-only";
import { site } from "@/config/site";
import { matchAreas } from "@/config/ph-areas";

/**
 * Address lookups, done on the server so the Google key never reaches the browser.
 *
 * With GOOGLE_MAPS_API_KEY set: Google Places (New) for suggestions and place
 * details, Google Geocoding for "use my location". Searches cover all of
 * Nigeria, biased towards Port Harcourt; whether we deliver is decided after
 * an address is picked.
 *
 * Without a key: free OpenStreetMap services. Photon for suggestions while
 * typing (when it's up), Nominatim for a search the customer asks for. Nominatim
 * allows one request a second and no search-as-you-type, so it's only called
 * on request, queued, and cached.
 */

export type ServerPlace = { id: string; title: string; subtitle: string; line: string; lat: number | null; lng: number | null; googlePlaceId?: string };
export type Provider = "google" | "osm";
type LatLng = { lat: number; lng: number };

const key = () => process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || "";
// Overridable for local tests against a fake API.
const PLACES_BASE = () => (process.env.GOOGLE_PLACES_API_BASE || "https://places.googleapis.com").replace(/\/$/, "");
const GEOCODE_BASE = () => (process.env.GOOGLE_GEOCODE_API_BASE || "https://maps.googleapis.com").replace(/\/$/, "");
const UA = `Goodlicious/1.0 (food delivery, ${site.city})`;

export function provider(): Provider {
  return key() ? "google" : "osm";
}

/* --------------------------------- Cache -------------------------------- */

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(k: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await fn();
  cache.set(k, { at: Date.now(), value });
  if (cache.size > 800) cache.delete(cache.keys().next().value!);
  return value;
}

/* -------------------------------- Google -------------------------------- */

async function googleSuggest(q: string, near: LatLng, session: string): Promise<ServerPlace[]> {
  const res = await fetch(`${PLACES_BASE()}/v1/places:autocomplete`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key() },
    body: JSON.stringify({
      input: q,
      sessionToken: session || undefined,
      includedRegionCodes: ["ng"],
      languageCode: "en",
      locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 50000 } },
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Google autocomplete ${res.status}`);
  const data = (await res.json()) as {
    suggestions?: Array<{ placePrediction?: { placeId: string; text: { text: string }; structuredFormat?: { mainText: { text: string }; secondaryText?: { text: string } } } }>;
  };
  return (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      id: p.placeId,
      googlePlaceId: p.placeId,
      title: p.structuredFormat?.mainText.text ?? p.text.text,
      subtitle: (p.structuredFormat?.secondaryText?.text ?? "").replace(/, Nigeria$/, ""),
      line: p.text.text.replace(/, Nigeria$/, ""),
      lat: null,
      lng: null,
    }));
}

async function googleDetails(id: string, session: string): Promise<ServerPlace | null> {
  const qs = session ? `?sessionToken=${encodeURIComponent(session)}&languageCode=en` : "?languageCode=en";
  const res = await fetch(`${PLACES_BASE()}/v1/places/${encodeURIComponent(id)}${qs}`, {
    // Essentials fields only: keeps the lookup in Google's cheapest tier.
    headers: { "X-Goog-Api-Key": key(), "X-Goog-FieldMask": "id,formattedAddress,location" },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Google details ${res.status}`);
  const d = (await res.json()) as { id?: string; formattedAddress?: string; location?: { latitude: number; longitude: number } };
  if (!d.location) return null;
  const line = (d.formattedAddress ?? "").replace(/, Nigeria$/, "");
  const [title, ...rest] = line.split(", ");
  return { id: d.id ?? id, googlePlaceId: d.id ?? id, title, subtitle: rest.join(", "), line, lat: d.location.latitude, lng: d.location.longitude };
}

async function googleReverse(p: LatLng): Promise<ServerPlace | null> {
  const url = `${GEOCODE_BASE()}/maps/api/geocode/json?latlng=${p.lat},${p.lng}&language=en&key=${encodeURIComponent(key())}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Google geocode ${res.status}`);
  const d = (await res.json()) as { status: string; results?: Array<{ place_id: string; formatted_address: string; types: string[] }> };
  if (d.status !== "OK" || !d.results?.length) return null;
  // Prefer a street-level result over the plus code Google sometimes puts first.
  const r = d.results.find((x) => !x.types.includes("plus_code")) ?? d.results[0];
  const line = r.formatted_address.replace(/, Nigeria$/, "");
  const [title, ...rest] = line.split(", ");
  return { id: r.place_id, title, subtitle: rest.join(", "), line, lat: p.lat, lng: p.lng };
}

/* ----------------------------- OpenStreetMap ----------------------------- */

let photonDownUntil = 0;

type PhotonFeature = { geometry: { coordinates: [number, number] }; properties: Record<string, string | number | undefined> };

function photonToPlace(f: PhotonFeature, i: number): ServerPlace {
  const p = f.properties;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const title = String(p.name || street || p.district || p.locality || p.city || "Unnamed place");
  const area = [p.district || p.locality, p.city || p.county, p.state].filter((x, j, arr) => x && arr.indexOf(x) === j);
  const subtitle = [street && street !== title ? street : null, ...area].filter(Boolean).join(", ");
  return { id: `p${p.osm_id ?? i}`, title, subtitle, line: [title, subtitle].filter(Boolean).join(", "), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
}

async function photon(path: string): Promise<PhotonFeature[] | null> {
  if (Date.now() < photonDownUntil) return null;
  try {
    const res = await fetch(`https://photon.komoot.io${path}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(String(res.status));
    return ((await res.json()) as { features: PhotonFeature[] }).features;
  } catch {
    photonDownUntil = Date.now() + 5 * 60_000; // Don't make everyone wait while it's down.
    return null;
  }
}

let nominatimQueue: Promise<unknown> = Promise.resolve();
/** Nominatim's policy: at most one request a second, with an identifying User-Agent. */
function nominatim<T>(path: string): Promise<T> {
  const run = nominatimQueue.then(async () => {
    const res = await fetch(`https://nominatim.openstreetmap.org${path}`, { headers: { "User-Agent": UA, "Accept-Language": "en" }, signal: AbortSignal.timeout(8000) });
    await new Promise((r) => setTimeout(r, 1000));
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return (await res.json()) as T;
  });
  nominatimQueue = run.catch(() => {});
  return run;
}

type NominatimResult = { place_id: number; lat: string; lon: string; name?: string; display_name: string; address?: Record<string, string> };

function nominatimToPlace(r: NominatimResult): ServerPlace {
  const a = r.address ?? {};
  const street = [a.house_number, a.road].filter(Boolean).join(" ");
  const title = r.name || street || a.suburb || a.city || r.display_name.split(",")[0];
  const area = [a.suburb || a.neighbourhood, a.city || a.town || a.county, a.state].filter((x, i, arr) => x && arr.indexOf(x) === i);
  const subtitle = [street && street !== title ? street : null, ...area].filter(Boolean).join(", ");
  return { id: `n${r.place_id}`, title, subtitle, line: [title, subtitle].filter(Boolean).join(", "), lat: Number(r.lat), lng: Number(r.lon) };
}

/* --------------------------------- API ---------------------------------- */

const norm = (q: string) => q.trim().replace(/\s+/g, " ").toLowerCase();

/** Suggestions while typing. Empty (not an error) when the free service is down. */
export async function suggest(q: string, near: LatLng | null, session: string): Promise<ServerPlace[]> {
  const bias = near ?? site.kitchen;
  if (provider() === "google") return googleSuggest(q, bias, session);
  const local: ServerPlace[] = matchAreas(q).map((a) => ({
    id: `a-${a.name}`,
    title: a.name,
    subtitle: `${a.area}, Rivers State`,
    line: `${a.name}, ${a.area}`,
    lat: a.lat,
    lng: a.lng,
  }));
  const online = await cached(`s:${norm(q)}`, 10 * 60_000, async () => {
    const f = await photon(`/api/?q=${encodeURIComponent(q)}&limit=7&lang=en&lat=${bias.lat}&lon=${bias.lng}`);
    if (!f) throw new Error("suggestions-down");
    return f.filter((x) => !x.properties.countrycode || x.properties.countrycode === "NG").map(photonToPlace);
  }).catch(() => [] as ServerPlace[]);
  return [...local, ...online.filter((o) => !local.some((l) => l.title.toLowerCase() === o.title.toLowerCase()))].slice(0, 7);
}

/** A search the customer asked for (Enter, or "Search for …"). All of Nigeria. */
export async function search(q: string, near: LatLng | null, session: string): Promise<ServerPlace[]> {
  if (provider() === "google") return googleSuggest(q, near ?? site.kitchen, session);
  return cached(`q:${norm(q)}`, 60 * 60_000, async () => {
    const f = await photon(`/api/?q=${encodeURIComponent(q)}&limit=7&lang=en&lat=${site.kitchen.lat}&lon=${site.kitchen.lng}`);
    const fromPhoton = f?.filter((x) => x.properties.countrycode === "NG").map(photonToPlace) ?? [];
    if (fromPhoton.length) return fromPhoton;
    const r = await nominatim<NominatimResult[]>(`/search?format=jsonv2&addressdetails=1&limit=7&countrycodes=ng&q=${encodeURIComponent(q)}`);
    return r.map(nominatimToPlace);
  });
}

export async function details(id: string, session: string): Promise<ServerPlace | null> {
  if (provider() !== "google") return null;
  return cached(`d:${id}`, 24 * 60 * 60_000, () => googleDetails(id, session));
}

export async function reverse(p: LatLng): Promise<ServerPlace | null> {
  const k = `r:${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  if (provider() === "google") return cached(k, 24 * 60 * 60_000, () => googleReverse(p));
  return cached(k, 24 * 60 * 60_000, async () => {
    const f = await photon(`/reverse?lat=${p.lat}&lon=${p.lng}&limit=1&lang=en`);
    if (f?.[0]) return { ...photonToPlace(f[0], 0), lat: p.lat, lng: p.lng };
    const r = await nominatim<NominatimResult & { error?: string }>(`/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${p.lat}&lon=${p.lng}`);
    return r.error ? null : { ...nominatimToPlace(r), lat: p.lat, lng: p.lng };
  });
}
