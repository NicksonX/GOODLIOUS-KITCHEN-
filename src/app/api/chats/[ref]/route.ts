import { NextResponse, type NextRequest } from "next/server";
import { chatAccess, chatForBooking, toView } from "@/lib/chat";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";

/** Polled by the chat screens every few seconds. ?as=owner for the kitchen dashboard. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/chats/[ref]">) {
  const ref = normalizeReference((await ctx.params).ref);
  const noStore = { headers: { "Cache-Control": "no-store" } };
  if (!ref) return NextResponse.json({ error: "Not found" }, { status: 404, ...noStore });
  const user = await getUser();
  if (req.nextUrl.searchParams.get("as") === "owner") {
    if (user?.role !== "owner") return NextResponse.json({ error: "Not allowed" }, { status: 403, ...noStore });
    const chat = await chatForBooking(ref);
    return NextResponse.json({ chat: chat ? await toView(chat, "owner") : null }, noStore);
  }
  const access = await chatAccess(ref, user);
  if (!access) return NextResponse.json({ error: "Not found" }, { status: 404, ...noStore });
  return NextResponse.json({ chat: access.chat ? await toView(access.chat, "customer") : null }, noStore);
}
