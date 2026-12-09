import { NextResponse, type NextRequest } from "next/server";
import { details, provider, reverse, search, suggest } from "@/lib/places-server";

/**
 * GET /api/places?action=suggest|search&q=…&lat=…&lng=…&session=…
 *     /api/places?action=details&id=…&session=…
 *     /api/places?action=reverse&lat=…&lng=…
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const action = p.get("action");
  const session = (p.get("session") ?? "").slice(0, 64).replace(/[^\w-]/g, "");
  const lat = Number(p.get("lat"));
  const lng = Number(p.get("lng"));
  const near = p.has("lat") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  const headers = { "Cache-Control": "no-store" };
  const prov = provider();
  try {
    if (action === "suggest" || action === "search") {
      const q = (p.get("q") ?? "").trim().slice(0, 120);
      if (q.length < 3) return NextResponse.json({ provider: prov, places: [] }, { headers });
      const places = action === "suggest" ? await suggest(q, near, session) : await search(q, near, session);
      return NextResponse.json({ provider: prov, places }, { headers });
    }
    if (action === "details") {
      const id = (p.get("id") ?? "").slice(0, 300);
      if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400, headers });
      return NextResponse.json({ provider: prov, place: await details(id, session) }, { headers });
    }
    if (action === "reverse") {
      if (!near) return NextResponse.json({ error: "Missing position" }, { status: 400, headers });
      return NextResponse.json({ provider: prov, place: await reverse(near) }, { headers });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400, headers });
  } catch (e) {
    console.error("Address lookup failed:", (e as Error).message);
    return NextResponse.json({ provider: prov, error: "Address search is busy. Try again in a moment." }, { status: 502, headers });
  }
}
