# Owner decisions needed

The site works end to end today, but several values are **placeholders or demo numbers** so every page has something to show. Replace them before real customers use it.

Most business values live in `src/config/site.ts` (marked `PLACEHOLDER`). Dishes, prices and options live in `src/config/catalog.ts`. Prices and availability can also be changed from **/admin/menu**.

## Launch blockers

| # | Decision | Where it goes | Now |
|---|---|---|---|
| 1 | Phone, WhatsApp and email | `site.ts`: `phone`, `phoneHref`, `whatsapp`, `email` | Placeholder (`+234 800 000 0000`, `hello@goodlicious.example`) |
| 2 | Kitchen address and exact coordinates | `site.ts`: `kitchen` | Placeholder in Yaba. Delivery fees and distances are measured from here. |
| 3 | Opening hours | `site.ts`: `hours` | Example hours |
| 4 | Delivery pricing: base fee, per km, minimum, maximum, max distance, service fee, free-delivery threshold | `site.ts`: `delivery` | Demo: ₦800 + ₦150/km, ₦1,000 to ₦6,000, up to 30 km, ₦200 service fee |
| 5 | Real menu: dishes, descriptions, options and prices | `catalog.ts`, then `/admin/menu` | Demo prices from December 2026 public Lagos ranges (mid-range plates ₦4,500 to ₦8,000) |
| 6 | Catering rules: minimum and maximum guests, notice period, deposit, quote validity | `site.ts`: `catering` | Demo: 20 to 2,000 guests, 5 days' notice, 50% deposit, quotes valid 7 days |
| 7 | Catering packages and per-guest / per-tray prices | `catalog.ts` (catering section) | Demo prices |
| 8 | How customers pay | Checkout, order page | Online via Bachs (card / transfer / USSD) plus cash and card on delivery. Bachs keys and the webhook secret still need to be added before it accepts money. |
| 9 | Cancellation, change and refund policy | `/terms` | Draft |
| 10 | Privacy notice and terms reviewed by a lawyer (Nigeria Data Protection Act 2023) | `src/app/privacy`, `src/app/terms` | Draft, marked on the page |
| 11 | Your own food and event photos | `public/images`, `src/config/image-sources.json` | Licensed stock, labelled as illustrative |
| 12 | Your story and the face for the About page | `src/app/about/page.tsx` | Placeholder story; the particle portrait uses a stock photo |
| 13 | Social links | `site.ts`: `social` | Point to the platforms' home pages |
| 14 | Remove the demo logins and demo data | sign-in page, database | Done: demo buttons removed, every mock row wiped. Only the real owner account remains. |

## Before going live (technical)

| Decision | Notes | Now |
|---|---|---|
| Database | Postgres through Drizzle ORM, with migrations in `drizzle/`. Orders, bookings, tickets, users, chats and the email outbox all live there. | Postgres |
| Hosting and domain | Must be https so phones can share GPS. Serverless hosts (Vercel, Netlify) now work: data is in Postgres, not a local file. | Local only |
| Google sign-in | Google Cloud OAuth client (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) plus the production redirect URI. Without it the site falls back to email and password. | Keys needed |
| `DATABASE_URL` and `SESSION_SECRET` | Both required in the host's environment. Production won't start without `SESSION_SECRET`; the database connection fails loudly without `DATABASE_URL`. | Set locally in `.env.local` |
| Address search | Free OpenStreetMap search (Photon, with Nominatim for Enter). Their public servers are shared and can be slow; for real traffic, either add a Google key (`NEXT_PUBLIC_GOOGLE_MAPS_KEY`, needs billing) or a paid OpenStreetMap geocoder. | Free public servers |
| Online payments | Bachs. Needs `BACHS_API_KEY` + `BACHS_WEBHOOK_SECRET`, the webhook URL registered in the Bachs dashboard, and a public `SITE_URL` (Bachs refuses localhost). | Keys needed |
| Order and quote notifications | Email, SMS or WhatsApp to the kitchen when an order comes in, and to customers when status changes. Needs a provider and customer consent. | Off: the dashboard refreshes every 8 seconds instead |
| Real dispatch tracking | The bike on the tracking page follows order status, not a rider's GPS. | Status-based |
| Analytics | A privacy-friendly tool plus a notice. | Off |

## How unknowns show on the site

| Missing | What visitors see |
|---|---|
| Event price | A live estimate while booking, clearly labelled; the real price comes in the kitchen's written quote |
| Address beyond the delivery range | Checkout says how far it is and the maximum distance; pickup still works |
| Kitchen closed | Owner switches "accepting orders" off in /admin/settings; menu shows "Closed for orders" |
| Photos | Every stock photo is credited on `/credits` |
