import { NextResponse, type NextRequest } from "next/server";
import { chatForBooking } from "@/lib/chat";
import { acceptChat, cleanBody, closeChat, ownerSays } from "@/lib/db/repo/chats";
import { logWhatsApp, parseWebhook, routeReply, tellOwner, verifySignature, whatsappConfig } from "@/lib/whatsapp";

/**
 * WhatsApp Cloud API webhook. Meta calls GET once to verify the URL, then
 * POSTs every message sent to the business number. Only the owner's own
 * number is listened to; her replies are posted into the matching event chat.
 */
export async function GET(req: NextRequest) {
  const c = whatsappConfig();
  const p = req.nextUrl.searchParams;
  if (c && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === c.verifyToken) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const c = whatsappConfig();
  if (!c) return new NextResponse("Not configured", { status: 404 });
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), c.appSecret)) {
    return new NextResponse("Bad signature", { status: 401 });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad JSON", { status: 400 });
  }

  for (const msg of parseWebhook(payload)) {
    if (msg.from !== c.ownerNumber) continue; // Customers never message this number directly.
    const route = await routeReply(msg);
    if (!route || !(await chatForBooking(route.bookingRef))) {
      await logWhatsApp("in", false, `Unmatched reply: "${msg.body.slice(0, 60)}"`);
      await tellOwner("We couldn't tell which customer that was for. Swipe to reply on their message, or start your message with the booking reference, e.g. EV-4KQ7M2.");
      continue;
    }
    const command = route.body.trim().toUpperCase();
    if (command === "ACCEPT") await acceptChat(route.bookingRef);
    else if (command === "END" || command === "CLOSE") await closeChat(route.bookingRef);
    else {
      const text = cleanBody(route.body);
      if (text) await ownerSays(route.bookingRef, text, "whatsapp");
    }
    await logWhatsApp("in", true, `owner → ${route.bookingRef}`);
  }
  // Always 200 for a valid, signed request so Meta doesn't keep retrying.
  return NextResponse.json({ ok: true });
}
