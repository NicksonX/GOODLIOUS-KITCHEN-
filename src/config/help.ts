import { site } from "./site";

export type HelpTopicId = "orders" | "delivery" | "payments" | "catering" | "account" | "food";

export type HelpArticle = { id: string; topic: HelpTopicId; q: string; a: string; keywords: string[]; link?: { href: string; label: string } };

export const helpTopics: Array<{ id: HelpTopicId; title: string; blurb: string; icon: string }> = [
  { id: "orders", title: "Orders", blurb: "Tracking, changes, missing items", icon: "receipt" },
  { id: "delivery", title: "Delivery", blurb: "Areas, fees, times, riders", icon: "bike" },
  { id: "payments", title: "Payments & refunds", blurb: "Transfer, cash, refunds", icon: "wallet" },
  { id: "catering", title: "Catering & events", blurb: "Quotes, deposits, menus", icon: "chef" },
  { id: "food", title: "Food & allergies", blurb: "Ingredients, spice, portions", icon: "leaf" },
  { id: "account", title: "Account", blurb: "Sign in, addresses, data", icon: "user" },
];

export const helpArticles: HelpArticle[] = [
  {
    id: "receipt",
    topic: "orders",
    q: "How do I get a receipt?",
    a: "Every order has a receipt. Open the order, then tap “View & download receipt” and “Download PDF”. We also email it to you when you order and when it's delivered. Catering bookings have their own quote receipt on the booking page.",
    keywords: ["receipt", "invoice", "pdf", "proof", "email", "download"],
    link: { href: "/account/orders", label: "My orders" },
  },
  {
    id: "outside-ph",
    topic: "delivery",
    q: "Do you deliver outside Port Harcourt?",
    a: `Not yet. We deliver within about ${site.delivery.maxKm} km of our kitchen in ${site.city} (GRA, Trans-Amadi, Rumuola, Woji, Rumuokoro, Choba, Eliozu and more). If you pick an address outside that, we'll tell you straight away, before you pay.`,
    keywords: ["outside", "lagos", "abuja", "far", "area", "deliver", "location", "address"],
  },
  {
    id: "event-chat",
    topic: "catering",
    q: "How do I chat with the events team?",
    a: "Open your booking and write in the chat at the bottom, or go to Account → Chats. Your booking details are shared with the team automatically, so you don't have to repeat them. Once a team member accepts the chat, replies show up right there, and we email you if you're away.",
    keywords: ["chat", "talk", "message", "events team", "whatsapp", "contact", "question", "booking"],
    link: { href: "/account/chats", label: "Open my chats" },
  },
  {
    id: "assembly",
    topic: "catering",
    q: "Do you cater JW assemblies and conventions?",
    a: "Yes. We make packed lunches for circuit assemblies and regional conventions: sealed packs, labelled by congregation, delivered before the midday break. Pick “Assemblies & conventions” when you plan your event, tell us the number of packs per day, and we'll send a quote within 24 hours.",
    keywords: ["jw", "assembly", "convention", "jehovah", "witness", "packed lunch", "congregation", "pack"],
    link: { href: "/catering/book?occasion=assembly", label: "Plan assembly lunches" },
  },
  {
    id: "track",
    topic: "orders",
    q: "Where is my order?",
    a: "Open the order from My orders, or use Track order with your reference (it starts with GL-) and phone number. The page updates live as the kitchen cooks, packs and sends it out.",
    keywords: ["where", "track", "status", "late", "order", "how long"],
    link: { href: "/track", label: "Track an order" },
  },
  {
    id: "cancel",
    topic: "orders",
    q: "Can I change or cancel my order?",
    a: "You can cancel from the order page until the kitchen confirms it. After that, message us quickly and we'll do our best. Once food is cooking we can't take it back, but we can usually add items.",
    keywords: ["cancel", "change", "edit", "wrong", "modify"],
  },
  {
    id: "missing",
    topic: "orders",
    q: "Something is missing or wrong in my order",
    a: "Sorry about that. Open a support request with your order reference and a photo if you can. We'll refund the missing item or send it over, usually the same day.",
    keywords: ["missing", "wrong", "cold", "spilled", "complaint", "refund item"],
    link: { href: "/support/new?topic=order", label: "Report a problem" },
  },
  {
    id: "areas",
    topic: "delivery",
    q: "Where do you deliver?",
    a: `We deliver up to ${site.delivery.maxKm} km from our kitchen in ${site.city}. Add your address at checkout or tap "Use my current location" and you'll see straight away if we can reach you.`,
    keywords: ["deliver", "area", "location", "gra", "trans-amadi", "rumuokoro", "woji", "choba", "obio", "akpor", "far", "distance"],
  },
  {
    id: "fee",
    topic: "delivery",
    q: "How much is delivery?",
    a: "Delivery is worked out from distance: a base fee plus a small amount per kilometre, with a minimum and a cap. You always see the exact fee before you place the order.",
    keywords: ["fee", "delivery cost", "how much", "charge", "price of delivery"],
  },
  {
    id: "time",
    topic: "delivery",
    q: "How long does delivery take?",
    a: `Most orders arrive in ${site.prepMinutes + 10} to ${site.prepMinutes + 45} minutes, depending on distance and traffic. You can also schedule an order for later at checkout.`,
    keywords: ["time", "long", "minutes", "fast", "schedule", "later"],
  },
  {
    id: "pay",
    topic: "payments",
    q: "How can I pay?",
    a: "Bank transfer, cash on delivery or card on delivery (POS). Online card payments are coming soon. For transfers, use your order reference as the narration.",
    keywords: ["pay", "payment", "card", "transfer", "cash", "pos", "bank"],
  },
  {
    id: "refund",
    topic: "payments",
    q: "How do refunds work?",
    a: "If we cancel or can't deliver, you get a full refund. For missing items we refund the item. Transfers are refunded to the same account within 1 to 3 working days.",
    keywords: ["refund", "money back", "charged", "double"],
  },
  {
    id: "quote",
    topic: "catering",
    q: "How do catering quotes work?",
    a: `Tell us your date, guest count and the food you want. You'll see an estimate straight away. We then send a written quote you can accept online. A ${site.catering.depositPercent}% deposit confirms the date.`,
    keywords: ["catering", "quote", "event", "party", "wedding", "deposit", "book", "owambe"],
    link: { href: "/catering/book", label: "Start a booking" },
  },
  {
    id: "notice",
    topic: "catering",
    q: "How much notice do you need for events?",
    a: `At least ${site.catering.leadTimeDays} days for most events, and 3 to 4 weeks for weddings over 300 guests. For rush jobs, chat with us and we'll tell you honestly if we can do it.`,
    keywords: ["notice", "how early", "advance", "rush", "urgent", "short notice"],
  },
  {
    id: "minimum",
    topic: "catering",
    q: "Is there a minimum number of guests?",
    a: `We cater from ${site.catering.minGuests} guests. For smaller gatherings, our party trays on the menu work well.`,
    keywords: ["minimum", "small", "few guests", "how many"],
  },
  {
    id: "allergies",
    topic: "food",
    q: "Do you handle allergies?",
    a: "Tell us in the kitchen note on each dish or in your booking. Our kitchen handles peanuts, shellfish, gluten and eggs, so we can't promise zero cross-contact, but we'll always tell you what's in a dish.",
    keywords: ["allergy", "allergies", "peanut", "nut", "gluten", "shellfish", "halal", "vegetarian", "vegan"],
  },
  {
    id: "spice",
    topic: "food",
    q: "Can I make it less spicy?",
    a: "Yes. Many dishes have a mild, medium or very hot choice. For others, add a kitchen note like “less pepper”.",
    keywords: ["spicy", "pepper", "hot", "mild"],
  },
  {
    id: "account",
    topic: "account",
    q: "Do I need an account to order?",
    a: "No. You can check out as a guest and track with your reference. An account saves your addresses and keeps all your orders and events in one place.",
    keywords: ["account", "sign up", "register", "guest", "login", "password"],
  },
  {
    id: "data",
    topic: "account",
    q: "How do I delete my data?",
    a: "Send a support request with the topic “My account” and we'll delete your account and order history, except what we must keep for tax records.",
    keywords: ["delete", "data", "privacy", "remove account"],
    link: { href: "/support/new?topic=account", label: "Request deletion" },
  },
];

export function searchHelp(q: string, limit = 3): HelpArticle[] {
  const words = q.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  if (!words.length) return [];
  return helpArticles
    .map((a) => {
      const hay = `${a.q} ${a.keywords.join(" ")}`.toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? (a.keywords.some((k) => k.includes(w)) ? 3 : 1) : 0), 0);
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map((x) => x.a);
}
