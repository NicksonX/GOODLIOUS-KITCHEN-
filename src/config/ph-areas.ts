/**
 * Port Harcourt areas, estates and landmarks with approximate centre points.
 * Used for instant suggestions while typing when there's no Google key and the
 * free OpenStreetMap service is slow. Coordinates are area centres (looked up on
 * OpenStreetMap), good enough for a delivery fee; customers add a landmark.
 */
export type Area = { name: string; area: string; lat: number; lng: number; alt?: string[] };

export const PH_AREAS: Area[] = [
  { name: "GRA Phase 1", area: "Port Harcourt", lat: 4.8065, lng: 7.011 },
  { name: "GRA Phase 2", area: "Port Harcourt", lat: 4.8155, lng: 7.0045, alt: ["Tombia", "Olu Obasanjo"] },
  { name: "GRA Phase 3", area: "Port Harcourt", lat: 4.825, lng: 6.995 },
  { name: "Old GRA", area: "Port Harcourt", lat: 4.779, lng: 7.0125, alt: ["Government House", "Forces Avenue"] },
  { name: "D-Line", area: "Port Harcourt", lat: 4.798, lng: 7.001, alt: ["D/Line", "Dline"] },
  { name: "Diobu", area: "Port Harcourt", lat: 4.8, lng: 7.0073, alt: ["Mile 2"] },
  { name: "Mile 1", area: "Diobu, Port Harcourt", lat: 4.793, lng: 6.999 },
  { name: "Mile 3", area: "Diobu, Port Harcourt", lat: 4.809, lng: 6.99 },
  { name: "Rumuola", area: "Obio/Akpor", lat: 4.8327, lng: 6.9979 },
  { name: "Rumuokoro", area: "Obio/Akpor", lat: 4.8673, lng: 6.9938 },
  { name: "Rumuigbo", area: "Obio/Akpor", lat: 4.8375, lng: 7.0115 },
  { name: "Rumuibekwe", area: "Obio/Akpor", lat: 4.848, lng: 7.035, alt: ["Shell RA"] },
  { name: "Rumuomasi", area: "Obio/Akpor", lat: 4.8363, lng: 7.0258 },
  { name: "Rumuogba", area: "Obio/Akpor", lat: 4.827, lng: 7.05 },
  { name: "Rumuodara", area: "Obio/Akpor", lat: 4.8614, lng: 7.0315 },
  { name: "Rumuokwuta", area: "Obio/Akpor", lat: 4.841, lng: 6.988 },
  { name: "Rumueme", area: "Obio/Akpor", lat: 4.8262, lng: 6.9814 },
  { name: "Rumuolumeni", area: "Obio/Akpor", lat: 4.815, lng: 6.94, alt: ["IAUE"] },
  { name: "Rumuokwurusi", area: "Obio/Akpor", lat: 4.842, lng: 7.075 },
  { name: "Woji", area: "Obio/Akpor", lat: 4.835, lng: 7.065, alt: ["YKC", "Woji Estate"] },
  { name: "Elelenwo", area: "Obio/Akpor", lat: 4.8656, lng: 7.1015 },
  { name: "Eliozu", area: "Obio/Akpor", lat: 4.865, lng: 7.05 },
  { name: "Ada George", area: "Obio/Akpor", lat: 4.8284, lng: 6.9765 },
  { name: "Nkpolu", area: "Obio/Akpor", lat: 4.823, lng: 6.97 },
  { name: "Choba", area: "Obio/Akpor", lat: 4.893, lng: 6.9, alt: ["Uniport"] },
  { name: "Alakahia", area: "Obio/Akpor", lat: 4.8988, lng: 6.9285 },
  { name: "University of Port Harcourt", area: "Choba", lat: 4.9054, lng: 6.9228, alt: ["Uniport", "UPH"] },
  { name: "Rivers State University", area: "Nkpolu-Oroworukwo", lat: 4.797, lng: 6.9808, alt: ["RSU", "UST"] },
  { name: "Trans-Amadi", area: "Port Harcourt", lat: 4.8161, lng: 7.0316, alt: ["Trans Amadi", "Slaughter"] },
  { name: "Elekahia", area: "Port Harcourt", lat: 4.8143, lng: 7.0212 },
  { name: "Amadi-Ama", area: "Port Harcourt", lat: 4.8048, lng: 7.0277 },
  { name: "Oginigba", area: "Port Harcourt", lat: 4.8178, lng: 7.0298 },
  { name: "Garrison", area: "Port Harcourt", lat: 4.8087, lng: 7.04 },
  { name: "Waterlines", area: "Port Harcourt", lat: 4.819, lng: 7.024 },
  { name: "Abuloma", area: "Port Harcourt", lat: 4.7784, lng: 7.0592 },
  { name: "Borokiri", area: "Port Harcourt", lat: 4.7466, lng: 7.0375 },
  { name: "Port Harcourt Town", area: "Port Harcourt", lat: 4.76, lng: 7.02, alt: ["Town", "Creek Road"] },
  { name: "Eneka", area: "Obio/Akpor", lat: 4.8997, lng: 7.0333 },
  { name: "Igwuruta", area: "Ikwerre", lat: 4.9544, lng: 7.0127 },
  { name: "Oyigbo", area: "Rivers State", lat: 4.8814, lng: 7.1335 },
  { name: "Eleme", area: "Rivers State", lat: 4.7507, lng: 7.1474, alt: ["Alesa", "Refinery"] },
  { name: "Onne", area: "Eleme", lat: 4.723, lng: 7.152 },
  { name: "Okrika", area: "Rivers State", lat: 4.6921, lng: 7.0615 },
  { name: "Peter Odili Road", area: "Trans-Amadi, Port Harcourt", lat: 4.8062, lng: 7.0482 },
  { name: "Aba Road", area: "Port Harcourt", lat: 4.8464, lng: 7.0213 },
  { name: "Ikwerre Road", area: "Port Harcourt", lat: 4.8024, lng: 6.9903 },
  { name: "Stadium Road", area: "Port Harcourt", lat: 4.8268, lng: 7.0152 },
  { name: "Olu Obasanjo Road", area: "Port Harcourt", lat: 4.8122, lng: 7.0028 },
  { name: "East-West Road", area: "Port Harcourt", lat: 4.8614, lng: 7.0315 },
  { name: "Airport Road", area: "Port Harcourt", lat: 4.95, lng: 6.97 },
  { name: "Port Harcourt Pleasure Park", area: "Aba Road, Port Harcourt", lat: 4.8375, lng: 7.0115, alt: ["Pleasure Park"] },
  { name: "Port Harcourt Mall", area: "Azikiwe Road, Port Harcourt", lat: 4.7754, lng: 7.0134, alt: ["PH Mall", "Spar"] },
  { name: "Adokiye Amiesimaka Stadium", area: "Omagwa", lat: 4.98, lng: 6.94 },
  { name: "Liberation Stadium", area: "Elekahia, Port Harcourt", lat: 4.8249, lng: 7.0219 },
  { name: "Hotel Presidential", area: "Aba Road, Port Harcourt", lat: 4.8155, lng: 7.0145 },
];

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Areas whose name (or another name for it) contains what was typed. */
export function matchAreas(q: string, limit = 4): Area[] {
  const t = squash(q);
  if (t.length < 2) return [];
  const scored = PH_AREAS.map((a) => {
    const names = [a.name, ...(a.alt ?? [])].map(squash);
    const best = Math.min(...names.map((n) => (n.startsWith(t) ? 0 : n.includes(t) ? 1 : t.includes(n) && n.length > 3 ? 2 : 9)));
    return { a, best };
  }).filter((x) => x.best < 9);
  return scored.sort((x, y) => x.best - y.best).slice(0, limit).map((x) => x.a);
}
