# Goodlicious

Website for Goodlicious, a Port Harcourt Nigerian kitchen. Two halves:

- **Food delivery**: menu with photos and options, cart with + / − steppers, checkout with delivery or pickup, ASAP or scheduled, and live order tracking.
- **Event catering**: a step-by-step booking with photo dish cards and quantity steppers, a live estimate, then a written quote from the kitchen that the customer accepts.

Plus a support centre (help articles, tickets as a chat thread), customer accounts, and a kitchen dashboard for the owner.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and motion. Data lives in **PostgreSQL** through **Drizzle ORM**; migrations are committed in `drizzle/`.

- **OWNER_DECISIONS.md**: what the owner still needs to decide or replace before launch
- **IMAGE_SOURCES.md**: every photo, its license and credit
- **BRAND.md**: logo, colours, type, voice
- **docs/old/ARCHITECTURE.md**: the earlier Supabase Auth design, kept for reference only

## Run it

Needs Node.js 20.9 or newer, and a Postgres database.

```bash
npm install
cp .env.example .env.local     # then set DATABASE_URL, SESSION_SECRET, SITE_URL
npm run db:migrate             # create the tables
npm run dev
```

Open http://localhost:3000. `npm run dev` first downloads any missing stock photos into `public/images/stock` (`npm run images` retries).

**Local Postgres with Docker:**

```bash
docker run --name goodlicious-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=goodlicious -p 5432:5432 -d postgres:16
# DATABASE_URL=postgres://postgres:postgres@localhost:5432/goodlicious
```

**Supabase / Neon:** copy the **pooled** connection string into `DATABASE_URL`, then run `npm run db:migrate` from your machine. On Supabase use the *Session pooler* (port 5432) for local work and the *Transaction pooler* (port 6543) on serverless hosts; both need `?sslmode=require` and the password percent-encoded (`@` → `%40`, `#` → `%23`). The direct `db.<ref>.supabase.co` host is IPv6-only on newer projects, so the pooler is the one to use.

If a database command or a page suddenly fails with `getaddrinfo ENOTFOUND ...pooler.supabase.com`, the network's DNS is refusing to resolve the pooler's CNAME — some phone hotspots do this intermittently. The database is fine: retry, or switch network. Check with `dscacheutil -q host -a name <pooler-host>` before changing anything.

## Owner access

These addresses are **always** the kitchen owner, whether or not an account exists yet. The first sign-in with one of them creates or promotes the account, and `/admin` unlocks immediately:

- `web3caleb@gmail.com`
- `calebjoshua5333@gmail.com`

They are defined in `src/lib/owners.ts`; add more with `OWNER_EMAILS=a@b.com,c@d.com` (comma-separated) in the environment. The check runs on Google sign-in, on email/password sign-in and on sign-up, and it is safe to leave in place: an existing account is promoted on its next sign-in.

You can also create or promote an owner by hand:

```bash
npm run db:owner -- owner@example.com "Ibinabo"
```

With no arguments, `npm run db:owner` lists the current owner(s).

## Google sign-in

Real Google sign-in is already built (OpenID Connect with PKCE, state and nonce checks). It switches on as soon as these two values are set:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

1. Open **Google Cloud Console → APIs & Services → Credentials**. Create (or pick) a project.
2. **OAuth consent screen** (now "Google Auth Platform"): External, add the app name, support email and the kitchen's domain. Add your email under **Test users** while the app is in testing, or publish it.
3. **Create credentials → OAuth client ID → Web application.**
   - Authorised JavaScript origins: `http://localhost:3000` and `https://your-domain.com`
   - Authorised redirect URIs: `http://localhost:3000/auth/google/callback` and `https://your-domain.com/auth/google/callback`
4. Copy the client ID and secret into `.env.local` (and the host's environment), set `SITE_URL` to the public address, and restart.

Without the keys the Google button is hidden and email/password sign-in still works. The redirect URI at Google must match `${SITE_URL}/auth/google/callback` exactly, including http vs https and any trailing path.

## Payments (Bachs)

Checkout offers **Pay online** (card, bank transfer or USSD) alongside cash and card on delivery. When the customer taps **Pay now** on their order page, the server creates a [Bachs](https://docs.bachs.io) checkout for the order total and redirects them to Bachs' hosted page. The webhook marks the order paid.

1. In the Bachs dashboard, create an API key (start with `sk_sandbox_…`) and put it in `BACHS_API_KEY`.
2. **Developer Portal → Webhooks → Add destination** with:

   ```
   https://your-domain.com/api/payments/bachs/webhook
   ```

   Subscribe to `checkout.completed` and `collection.succeeded` (the failure events are optional). Copy the endpoint's signing secret into `BACHS_WEBHOOK_SECRET`.
3. Set `SITE_URL` to the public address. Bachs refuses `localhost` in `success_url`, so online payments only work on a deployed site or through a tunnel (ngrok, cloudflared) set as `SITE_URL`.

The webhook verifies `X-Bachs-Signature-V2` / `X-Bachs-Signature` against the raw body and is the source of truth; the return trip to `?paid=1` only asks Bachs to confirm, so a customer closing the tab can't lose a payment.

## Demo data (development only)

The app ships with a deterministic demo seed for screenshots and local testing. It refuses to write into a hosted database unless forced:

```bash
npm run db:seed -- --force    # demo data (never run against production)
npm run db:wipe -- --yes      # delete every row, keep the tables and one settings row
npm run db:import             # import an old .data/goodlicious-demo.json instead
```

Never run `db:seed` against the production database. `db:wipe` is the one used before launch.

## Where data lives

- **PostgreSQL**, accessed only through `src/lib/db/repo/*` with Drizzle. `src/lib/db/schema.ts` is the schema, `src/lib/db/types.ts` the TypeScript shapes pages use, `drizzle/` the generated SQL migrations.
- `.env.local` holds `DATABASE_URL`, `SESSION_SECRET` and the optional integrations (both required values must never be committed).
- Sessions are signed cookies (HMAC) over the app's own `users` table — auth is not Supabase Auth. Production refuses to start without `SESSION_SECRET`.
- Guests can place orders and bookings; a signed cookie remembers which references are theirs so they can track them.
- Money is stored in kobo as integers. The server re-prices every order and booking from the catalogue, so a tampered cart can't change the total. Delivery fee is distance-based from the kitchen (`src/config/site.ts`).

### Database commands

| Command | What it does |
|---|---|
| `npm run db:generate` | Generate a new SQL migration from `src/lib/db/schema.ts` into `drizzle/` |
| `npm run db:migrate` | Apply pending migrations to `DATABASE_URL` |
| `npm run db:owner -- email@example.com` | Create or promote the kitchen owner |
| `npm run db:wipe -- --yes` | Delete every row, keep the tables, reset settings |
| `npm run db:seed` | Demo data, local only (`--force` to override the hosted-DB guard) |
| `npm run db:import` | Import an old `.data/goodlicious-demo.json` |
| `npm run db:pin-url` | Local only: pin `DATABASE_URL` to a reachable Supabase pooler IP when the network can't resolve its hostname |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:reset` | Drop, re-migrate and re-seed (local development) |

Never edit a migration that has already run: change `schema.ts`, run `db:generate`, commit the new SQL.

## Addresses and location

- **"Use my current location"** asks the browser for GPS, then turns the coordinates into an address.
- **Typing** shows suggestions from Photon (free OpenStreetMap search, no key). Pressing Enter runs a full search, which falls back to OpenStreetMap's Nominatim if Photon is slow or down.
- **Google Places** is used instead if `GOOGLE_MAPS_API_KEY` is set. Google needs a billing account even within its free allowance.
- Browsers only share GPS on **https** or **localhost**. Testing on a phone over your Wi-Fi IP (`http://192.168…`) will show "Location only works on a secure page"; typing still works. Deploying to an https host fixes it.

## Pages

Customer side:
- `/` home: before/after hero (desktop), categories, promo banners, popular dishes, exploded-plate scroll, how it works, catering teaser, final call to action
- `/menu` sticky category tabs with scroll-spy, search, filters, item sheet with options, desktop cart panel
- `/checkout`, `/orders/GL-…` (live tracking, cancel, rate, reorder, receipt), `/track`
- `/catering`, `/catering/book` (6 steps), `/catering/bookings/EV-…` (accept quote, cancel)
- `/support`, `/support/new`, `/support/tickets/SP-…`
- `/account` overview, orders, bookings, support, profile, saved addresses
- `/about`, `/credits`, `/privacy` and `/terms` (drafts)

Kitchen dashboard (`/admin`, owner only):
- Overview: today's sales, live orders, 14-day revenue chart (with table view), best sellers, upcoming events, open support
- Orders board (New → Confirmed → Cooking → Out/ready → Done), order detail
- Event bookings and the quote builder (line items, discount, deposit, validity, message)
- Support inbox with quick replies and status
- Menu prices and availability, customers, settings (open/closed for orders, announcement bar)

Owners always see a **Customer view** bar across the top of the storefront with a link back to the dashboard, and the dashboard sidebar has the same link, so the kitchen can shop and place a test order without a second account.

Every admin page loads its data through `ownerRead()` (`src/lib/db/repo/admin.ts`), which checks the owner role itself. The layout's check alone isn't enough in Next.js 16, because pages render in parallel with layouts.

## Effects

In `src/components/effects/`. Each one turns off for "reduce motion" and most are desktop-only, falling back to a plain photo on phones.

| Effect | Where |
|---|---|
| Before/after hero (drag between food and events) | Home, desktop |
| Exploded view (plate parts spread out on scroll) | Home |
| Liquid distortion (scroll-driven ripple) | Home, suya section |
| Image accordion | Home catering section, catering page |
| Venom button (tendrils follow the cursor) | Home and catering final call to action |
| Dither explosion | Home final call to action |
| Spiral gallery | Catering hero |
| 3D parallax (WebGL depth on the hero plate) | Home hero, desktop |
| Particle portrait | About |
| ASCII animation | 404 page |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Downloads missing photos, starts the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types, then `tsc --noEmit` |
| `npm run images` | Downloads the stock photos listed in `src/config/image-sources.json` |
| `npm run db:*` | See the database table above |

## Deploying

### Vercel (tested)

1. **Import** the repository. Framework preset: Next.js (auto-detected), root directory `/`, build command `npm run build`. Node.js is pinned to 22.x in `package.json`.
2. **Add environment variables** (Project → Settings → Environment Variables), for Production *and* Preview:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Supabase **Session/Transaction pooler**, e.g. `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require` |
   | `SESSION_SECRET` | `openssl rand -base64 32` |
   | `SITE_URL` | `https://<project>.vercel.app` (or the custom domain) |
   | `NEXT_PUBLIC_SITE_URL` | Same value |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From Google Cloud Console |
   | `BACHS_API_KEY` | `sk_sandbox_…` or `sk_live_…` |
   | `BACHS_WEBHOOK_SECRET` | From the Bachs webhook endpoint |

   Locally, `npm run env:vercel -- https://<project>.vercel.app` prints this block from `.env.local`, swapping the pinned IP back to the Supabase hostname.

3. **Deploy**, then open **`/api/health`**. It answers `{ ok: true, database: "connected", configured: { … } }` when the deployment has everything. If a variable is missing, `configured` shows which one.
4. **Google**: add `https://<project>.vercel.app/auth/google/callback` to the OAuth client's authorised redirect URIs.
5. **Bachs**: add `https://<project>.vercel.app/api/payments/bachs/webhook` as a webhook destination, subscribe to `checkout.completed` and `collection.succeeded`, and copy its signing secret into `BACHS_WEBHOOK_SECRET`. Redeploy after changing variables.
6. Run `npm run db:migrate` and `npm run db:owner -- owner@example.com` from your machine (the app never migrates on its own).

The build does **not** need the database: the connection pool is created on the first request, so a missing variable shows up at `/api/health` instead of failing the build.

### Anywhere else

1. Create the database and set every variable from `.env.example` in the host's settings.
2. Run `npm run db:migrate` against it from CI or your machine.
3. Create the owner with `npm run db:owner -- owner@example.com`.
4. Add the production domain to Google's authorised origins and redirect URIs, and set `SITE_URL` to it.
5. Build and start. The app never touches the file system for data, so serverless hosts work.

## Checks run

- `npm run typecheck`, `npm run lint` and `npm run build` pass.
- Repository smoke test against Postgres: order placement with address saving, atomic timeline appends, paid-on-delivery rules, ratings, quote send/accept/expiry, chat open/reply/accept/close/reopen with correct message order, ticket threads, outbox emails, address limits.
- Browser click-through: cart → checkout with a saved Port Harcourt address → order placed; both sign-in paths; support ticket; event chat both ways; owner status change visible to the customer; every admin page; signed-out `/admin` redirects.

## Setup notes (December 2026)

- **Address search:** set `GOOGLE_MAPS_API_KEY` (Google Cloud → enable *Places API (New)* and *Geocoding API*, restrict the key to them). Lookups go through `/api/places`, so the key stays on the server. Without a key the site uses free OpenStreetMap plus a built-in list of Port Harcourt areas (`src/config/ph-areas.ts`). Any address in Nigeria can be searched. Anything more than `site.delivery.maxKm` (30 km) from the kitchen shows "We only deliver in Port Harcourt for now" and can't be ordered to.
- **Emails:** every email is saved to the outbox (Admin → Emails, which also previews every design). Set `RESEND_API_KEY` and `EMAIL_FROM` to send them for real. Templates are in `src/lib/email/templates.ts`. Emails go out for: welcome, order received (receipt), confirmed, rider on the way, ready, delivered (rate us), cancelled, catering request, quote ready, booking confirmed/declined/cancelled/completed, event-chat reply (at most one every 30 minutes), and help request and reply.
- **Receipts:** `/orders/[ref]/receipt` and `/catering/bookings/[ref]/receipt`. "Download PDF" uses the browser's Save as PDF.
- **Catering occasions:** birthdays are removed. *Assemblies & conventions* (JW circuit assemblies and regional conventions) has an "Assembly lunch pack" package.
