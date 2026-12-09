# Prompt for DeepSeek: connect Goodlicious to a real database

Copy everything below the line into DeepSeek, together with the project zip.

---

You are taking over **Goodlicious**, a Nigerian food delivery and event-catering website for one kitchen in **Port Harcourt, Rivers State**. The site is finished on the front end and works end to end on a **demo data store** (one JSON file). Your job is to move all data into **PostgreSQL**, with proper **migrations**, a **seed script**, and a clean way to run it locally and in production. Don't redesign anything, rewrite the copy, or change how the site behaves.

## 1. Stack (don't change it)

- **Next.js 16.5** (App Router, Turbopack) and **React 19.2**, TypeScript strict, Tailwind CSS v4, zod 4, motion, lucide-react.
- Next.js 16 differs from older versions. Before you touch routing, read `node_modules/next/dist/docs/`. In particular:
  - Route handlers take `ctx: RouteContext<'/path/[ref]'>` and `await ctx.params`.
  - `middleware.ts` is now `proxy.ts`.
  - A `page.tsx` may only export page things (default component, `metadata`, `generateMetadata`, and so on). Shared constants go in a separate file.
- Node 20.9 or newer. Run it with `npm install` then `npm run dev` on http://localhost:3000.
- Data is changed through **Server Actions** in `src/app/actions/*.ts`. A few **route handlers** live in `src/app/api/**` and `src/app/auth/**`.

## 2. How data works today (what you are replacing)

- `src/lib/store/db.ts` keeps the whole database as one object in `.data/goodlicious-demo.json`:
  - `read()` returns it.
  - `write(fn)` mutates it and saves it.
  - Both are **synchronous**.
- `src/lib/store/types.ts` holds **every data type**. Treat it as the source of truth for the schema.
- `src/lib/store/seed.ts` (`buildSeed()`) builds demo data. It covers:
  - Demo accounts.
  - Orders in every status.
  - Catering bookings with quotes.
  - Support tickets.
  - Two event chats.
- `src/lib/store/queries.ts` holds the read helpers. They also check who may see each order, booking or ticket.
- Files that call `read()` or `write()` directly:
  - `src/app/actions/{admin,auth,catering,orders,support,chat}.ts`
  - `src/lib/{chat,chat-mutations,google-auth,session,whatsapp}.ts`
  - `src/app/admin/layout.tsx`
  - Many pages under `src/app/account`, `src/app/admin`, `src/app/orders`, `src/app/catering/bookings`, `src/app/support`
  - `src/app/layout.tsx`

  Run `grep -rn "read()\|write(" src` for the full list.
- The **menu itself is in code** (`src/config/catalog.ts`). The owner's price changes and sold-out flags are stored as `settings.menu[itemId] = { priceKobo?, available? }`. Keep the menu in code and store only the overrides.
- **Auth is our own, not Supabase Auth**, and it must stay that way:
  - Signed HMAC cookies (`src/lib/session.ts`, which needs `SESSION_SECRET`).
  - Passwords hashed with scrypt (`src/lib/password.ts`).
  - Google sign-in via OIDC with PKCE (`src/lib/google-auth.ts`, `src/app/auth/google/*`).
  - Guests can follow their own orders through a signed cookie of refs (`rememberGuestRef` / `guestRefs`).
- The `supabase/` folder and `docs/ARCHITECTURE.md` describe an **older design** that doesn't match the current types. **Don't apply those migrations.** Delete them, or move them to `docs/old/`.

## 3. What to build

Use **PostgreSQL + Drizzle ORM + drizzle-kit** for the schema and migrations. Any Postgres host works: Supabase, Neon, Railway, or local Docker.

1. Install the packages:
   ```bash
   npm i drizzle-orm postgres
   npm i -D drizzle-kit tsx dotenv
   ```
2. Create these files:
   - `src/lib/db/client.ts`
     - `import "server-only"`.
     - A single shared `postgres(process.env.DATABASE_URL)` client, cached on `globalThis` in dev so hot reload doesn't open new pools.
     - `export const db = drizzle(client, { schema })`.
   - `src/lib/db/schema.ts`: the tables in section 4.
   - `drizzle.config.ts`:
     ```ts
     import "dotenv/config";
     import { defineConfig } from "drizzle-kit";
     export default defineConfig({
       schema: "./src/lib/db/schema.ts",
       out: "./drizzle",
       dialect: "postgresql",
       dbCredentials: { url: process.env.DATABASE_URL! },
     });
     ```
   - `scripts/seed.ts`: port `buildSeed()` so it inserts the same demo data. It must be idempotent: wipe the tables in FK order inside a transaction, then insert.
   - `scripts/import-json.ts` (optional): imports an existing `.data/goodlicious-demo.json` so the demo conversations and orders carry over.
3. Add these scripts to `package.json`:
   ```json
   "db:generate": "drizzle-kit generate",
   "db:migrate": "drizzle-kit migrate",
   "db:seed": "tsx scripts/seed.ts",
   "db:studio": "drizzle-kit studio",
   "db:reset": "drizzle-kit drop && drizzle-kit migrate && tsx scripts/seed.ts"
   ```
   - Commit the generated SQL in `drizzle/`.
   - Never edit a migration that has already run. Make a new one.
4. Replace the store with async repository functions, one file per area under `src/lib/db/repo/`:
   - `users.ts`, `orders.ts`, `bookings.ts`, `tickets.ts`, `chats.ts`, `whatsapp.ts`, `settings.ts`, `emails.ts`.
   - Keep the **same function names and return shapes** as today's helpers (`ordersFor`, `findOrderFor`, `chatBadge`, `customerChatList`, `ownerChatList`, `acceptChat`, `ownerSays`, and so on). That way pages change only by adding `await`.
   - Return objects shaped exactly like the types in `types.ts`. Convert snake_case rows to those types in the repo layer. Pages and components must not change beyond `await`.
   - Do every multi-step change in `db.transaction(...)`. Examples:
     - Placing an order and its first timeline entry.
     - Posting a chat message, recording the WhatsApp link, and logging the attempt.
     - Accepting a quote, which changes the booking status, the timeline and the chat note together.
   - Re-check prices on the server inside the transaction. `placeOrder` already re-prices from `src/config/catalog.ts` with `priceLine()`. Keep that.
   - Generate refs the same way the code does now. They are unique columns. On a unique-violation error, retry once with a new ref.
5. Delete `src/lib/store/db.ts`, and the `.data/` usage, only after every caller uses the repo. `npm run typecheck` will list anything you missed.

## 4. Schema

Map these from `src/lib/store/types.ts`:

- Money is **integer kobo**: `integer`, or `bigint` for totals if you prefer. Never use floats for money.
- Times are `timestamptz`, stored as ISO strings in the TS types.
- Keep snapshot data as `jsonb`.

| Table | Columns (main ones) | Notes |
|---|---|---|
| `users` | `id text pk`, `name`, `email text unique` (store lower-case), `phone`, `role text check in ('customer','owner')`, `password_hash text default ''`, `google_sub text unique null`, `avatar_url`, `demo bool default false`, `created_at` | `password_hash = ''` means a Google-only account |
| `addresses` | `id text pk`, `user_id fk→users on delete cascade`, `label`, `line`, `landmark`, `lat double`, `lng double`, `position int` | `User.addresses` |
| `orders` | `id`, `ref unique`, `user_id fk null on delete set null`, `contact_name`, `contact_phone`, `contact_email`, `lines jsonb` (PricedLine[]), `fulfilment`, `address jsonb null`, `distance_km real`, `scheduled_for timestamptz null`, `note`, `payment`, `paid bool`, `subtotal_kobo`, `delivery_kobo`, `service_kobo`, `total_kobo`, `status`, `eta_mins`, `timeline jsonb default '[]'`, `rating smallint null`, `created_at` | Index `(user_id)`, `(status)`, `(created_at desc)`. Append to the timeline atomically: `timeline = timeline \|\| $1::jsonb` |
| `bookings` | `id`, `ref unique`, `user_id`, `occasion`, `date date`, `time text`, `guests int`, `venue jsonb`, `package_id`, `estimate jsonb`, `service_ids text[]`, `contact_name`, `contact_phone`, `contact_email`, `notes`, `status`, `quote jsonb null`, `internal_notes jsonb default '[]'`, `timeline jsonb default '[]'`, `created_at` | Catering requests |
| `tickets` | `id`, `ref unique`, `user_id`, `name`, `email`, `phone`, `topic`, `subject`, `order_ref`, `status`, `created_at`, `updated_at` | Support |
| `ticket_messages` | `id`, `ticket_id fk cascade`, `from`, `body`, `at` | Index `(ticket_id, at)` |
| `chats` | `id`, `booking_ref unique fk→bookings.ref`, `user_id`, `customer_name`, `status`, `created_at`, `updated_at`, `accepted_at`, `closed_at`, `customer_read_at`, `owner_read_at` | One chat per booking |
| `chat_messages` | `id`, `chat_id fk cascade`, `from`, `body`, `at`, `via`, `card jsonb null`, `relay`, `audience` | Index `(chat_id, at)` |
| `whatsapp_links` | `wa_id text pk`, `booking_ref`, `at` | Matches the owner's WhatsApp replies to a chat. Delete rows older than 30 days |
| `whatsapp_log` | `id serial`, `at`, `dir`, `ok`, `detail` | Shown in Admin → Settings |
| `settings` | single row, `id int pk default 1 check (id = 1)`, `accepting_orders bool`, `announcement text` | |
| `menu_overrides` | `item_id text pk`, `price_kobo int null`, `available bool null` | `settings.menu` |
| `emails` | `id`, `to`, `subject`, `template`, `html`, `text`, `status` (`queued`/`sent`/`failed`/`logged`), `provider_id`, `error`, `ref`, `created_at`, `sent_at` | Outbox, see section 6 |

Add `check` constraints for the status enums. Use the same strings as the TS unions: `OrderStatus`, `BookingStatus`, `TicketStatus`, `ChatStatus`.

## 5. Environment variables

Put these in `.env.local` for local work and in the host's settings for production. Never commit them.

```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/goodlicious
SESSION_SECRET=            # 32+ random chars: openssl rand -base64 32
SITE_URL=https://your-domain   # used for Google sign-in and email links

# Google sign-in (optional; demo screen without it)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=      # redirect URI: ${SITE_URL}/auth/google/callback

# Google Maps address search (optional; free OpenStreetMap without it)
GOOGLE_MAPS_API_KEY=       # enable "Places API (New)" + "Geocoding API"; server-side only

# Owner's WhatsApp bridge for event chats (optional)
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_APP_SECRET=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_OWNER_NUMBER=
WHATSAPP_TEMPLATE_NAME=
WHATSAPP_TEMPLATE_LANG=en

# Emails (optional; saved to the outbox and shown in Admin → Emails without it)
RESEND_API_KEY=
EMAIL_FROM="Goodlicious <orders@your-domain>"
```

## 6. Emails and receipts

- The site sends transactional emails in Chowdeck/Glovo style:
  - Welcome.
  - Order placed (with receipt).
  - Order confirmed, rider on the way, delivered (with rate prompt), cancelled.
  - Catering request received, quote ready, booking confirmed.
  - Support reply.
- Templates are in `src/lib/email/`. Every email is first written to the outbox, then sent through Resend's HTTP API when `RESEND_API_KEY` is set.
- When you move to Postgres, keep that order: write to `emails` first, then send, then update `status`/`provider_id`/`error`. A failed email must never fail an order.
- If `src/lib/email/` is missing, build it to that spec:
  - Table-based HTML with inline styles.
  - Cream `#FFF8EE` background, red `#D7261E` and dark green `#10241C`.
  - A plain-text version of each email.
- Receipt pages are `/orders/[ref]/receipt` and `/catering/bookings/[ref]/receipt`. They are printable (Save as PDF) and use the same access rules as the order and booking pages.

## 7. Running it

**Local Postgres with Docker:**
```bash
docker run --name goodlicious-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=goodlicious -p 5432:5432 -d postgres:16
npm run db:generate   # creates SQL in ./drizzle from schema.ts
npm run db:migrate    # applies it
npm run db:seed       # demo data
npm run dev
```

**Hosted (Supabase or Neon):**
- Create a project and copy the **pooled** connection string into `DATABASE_URL`. On Supabase, use the "Transaction pooler", port 6543, and add `?prepare=false` for postgres.js.
- Run `npm run db:migrate` against it from your machine or CI.

**Production (for example Vercel):**
- Set all env vars.
- Run `npm run db:migrate` as a step before `next build`, or as a CI job.
- **Don't** run the seed in production. Create the owner account with a one-off script (`scripts/create-owner.ts <email>` sets `role = 'owner'`).
- The file system is read-only on these hosts, which is why the JSON store can't stay.

## 8. Rules

- Keep every security check that exists today:
  - `requireOwner()` on admin actions and pages.
  - The customer may see only their own orders, bookings and chats. Guests see theirs through the signed ref cookie or ref + phone.
  - `safeNext()` on redirects.
  - WhatsApp webhook signature check (`X-Hub-Signature-256`) and owner-number filter.
  - Google sign-in state, nonce and PKCE.
- Use parameterised queries only (Drizzle does this). No string-built SQL from user input.
- Validate input with the existing zod schemas before any write.
- Don't change UI text, layout or styling.
- After the change these must pass:
  - `npm run typecheck`
  - `npm run lint`
  - `npm run build`
- Click through:
  - Sign up, sign in (password and Google demo).
  - Add to cart, then checkout with delivery in Port Harcourt. An address outside PH must be refused.
  - Order tracking page. Admin: move the order through statuses, and the customer sees each step.
  - Book catering, then the customer writes in the event chat. The owner accepts in Admin → Chats and replies, and the customer sees it within 4 seconds. Owner sends a quote, customer accepts.
  - Support ticket, then owner reply.
  - Admin settings: toggle orders on/off, sold-out item, price change.
  - Emails appear in Admin → Emails.
- Give me:
  - The list of files changed.
  - The commands to run.
  - Anything you couldn't finish.
