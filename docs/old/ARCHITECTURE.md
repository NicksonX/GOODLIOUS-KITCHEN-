# Architecture and operations

> **Note (December 2026):** this describes the earlier Supabase design. The current build runs on a local JSON store with signed-cookie sessions (see README, "Where data lives"). Keep this as the plan for moving to a real database; the migrations it refers to are still in `supabase/`.

## Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4
- Supabase: Auth, Postgres with Row Level Security, Storage
- `@supabase/ssr` with cookie-backed sessions. `src/proxy.ts` (Next.js 16 replaces `middleware.ts` with `proxy.ts`) refreshes the session on account, admin, tracking and form routes only, so marketing pages stay static and cacheable.
- zod for server-side validation. No UI kit; the components are in `src/components`.

## Server execution model

One model: **Next.js Server Actions and Route Handlers on the Node.js runtime.** There are no Edge Functions to deploy separately.

| Who | How they reach the database | Key used |
|---|---|---|
| Visitors reading the menu and settings | `createPublicClient()`, anonymous role, through `public_menu()` and the settings row | Publishable key |
| Signed-in customers | `createClient()` with their session cookie. RLS limits them to their own rows. | Publishable key + session |
| The owner | `createClient()` with their session. Owner RPCs check `is_owner()` inside the database. | Publishable key + session |
| Guest submissions, tracking checks, rate limits, notification logs | `createAdminClient()` in server code only, after zod validation | Secret key (server env only) |

The secret key is imported only from files marked `import "server-only"`, so a mistaken import into a client component fails the build.

## Data model

| Table | Purpose |
|---|---|
| `user_roles` | Who is an owner. No customer policy can write here. |
| `profiles` | Name, phone, notification choice, deletion request. Customers can update only those columns. |
| `business_settings` | One row of public-safe settings, edited in /admin/settings |
| `menu_categories`, `menu_items`, `menu_item_options` | Menu. Owner-only table access. Public reads go through `public_menu()`, which hides prices the owner hasn't made visible. |
| `event_requests` | Catering requests, with an immutable `menu_snapshot` |
| `quotes`, `quote_items` | Quote revisions. A trigger freezes a quote once it leaves draft. |
| `orders`, `order_items` | Meal order requests with price snapshots |
| `status_events` | Timeline for requests and orders: status, quote and payment events, who did it, and whether the customer sees it |
| `internal_notes` | Owner-only notes |
| `payments` | Offline payments recorded by the owner (and online ones later) |
| `payment_webhook_events` | Provider webhook deliveries, unique per provider event id |
| `notification_logs` | Every acknowledgement attempt: queued, sent, failed or skipped |
| `contact_messages` | Contact form messages |
| `rate_limits` | Hashed connection keys and counts. Service role only. |

Money is stored as integer kobo (`bigint`). Unknown prices are `null`, never `0`. References look like `GL-7K3QX9MD`: 8 random characters from a 32-letter alphabet (40 bits), unique-indexed, never sequential.

## Row Level Security summary

RLS is on for every table. Anything not listed is denied.

| Table | anon | customer | owner |
|---|---|---|---|
| business_settings | read | read | read, update |
| menu tables | via `public_menu()` only | via `public_menu()` only | all |
| event_requests, orders (+items) | none | read own | read all; changes via RPCs |
| quotes, quote_items | none | read own, non-draft | read all; changes via `owner_save_quote()` |
| status_events | none | read own, customer-visible only | read all |
| internal_notes, payments, notification_logs, contact_messages, webhook events | none | none | read (and notes insert) |
| rate_limits | none | none | none |
| storage `menu-images` | public read | public read | upload, update, delete |

Owner-only RPCs (`owner_set_event_status`, `owner_set_order_status`, `owner_save_quote`, `owner_record_offline_payment`) are `security definer`, check `is_owner()` first, validate transitions, and write a `status_events` row with `auth.uid()` as the actor. `accept_quote()` runs as the request's owner (signed in) or as the service role after the tracking check.

## Status lifecycles

Booking state, payment state and notification state are separate columns and tables.

Event requests: `inquiry_received → reviewing ⇄ needs_information → quote_sent → quote_accepted → confirmed → in_preparation → ready → completed`, with `declined`, `cancelled` and `expired` as exits. Allowed moves live in `public.event_transition_ok()`; `src/lib/status.ts` mirrors them for the UI. Confirming, declining, cancelling, expiring and completing need an explicit "I've checked this" tick.

A request is never confirmed automatically. Same-day requests show a warning only, because there are no capacity rules yet.

Meal orders: `order_received → awaiting_confirmation → confirmed → preparing → ready_for_pickup | out_for_delivery → completed`, plus `cancelled` and `declined`.

Payment: `not_required, not_started, pending, partially_paid, paid, failed, refunded, offline_recorded`.

## Payments (provider undecided)

`src/lib/payments/provider.ts` defines a `PaymentProvider` interface. `getPaymentProvider()` returns `null`, so the webhook route answers 404 and the site says "Payment arranged after confirmation".

To add a provider later:

1. The owner picks a provider after checking current fees, settlement, onboarding and terms.
2. Implement `createCheckout`, `verifyWebhook` (signature check on the raw body) and `verifyTransaction` (server-to-server check).
3. Add a server action that creates a hosted checkout **only** for an accepted quote, for exactly the accepted deposit or total, with a reference like `GL-XXXXXXXX-Q2`.
4. In `/api/payments/webhook/[provider]`, after verification and idempotent storage, match reference, amount and currency, then record the payment and update `payment_status`. A browser redirect never marks anything as paid.
5. Set `PAYMENTS_ENABLED=true` only after testing in the provider's test mode.

Card numbers and CVVs never touch this app; customers pay on the provider's hosted page.

## Notifications

Acknowledgements go through `sendAcknowledgement()` in `src/lib/notifications.ts`. With no provider it logs a `skipped` row so the owner can see nothing was sent. With a provider, it claims an idempotency key first (so retries can't double-send), sends, and records `sent` or `failed`. Failures show in /admin and /admin/messages. Subject lines leave out event details because they appear in lock-screen previews.

## Location

Manual entry is the default and is always enough: state, city/LGA/area, address, and a prominent landmark field. Customers can paste a map link. No GPS, browser location or geocoding is required.

If geocoding is added later, put it behind a flag and a server proxy. The public OpenStreetMap Nominatim service allows at most one request per second, needs an identifying User-Agent or Referer, requires attribution and discourages bulk use (https://operations.osmfoundation.org/policies/nominatim/). Cache results, keep the provider switchable, and never make the form depend on it.

## Abuse protection

- zod validation and length limits on every input, on the server
- Hidden honeypot field and a minimum time-on-form check (no CAPTCHA puzzle for real people)
- Postgres-backed rate limits per hashed connection: 6 event requests, 10 orders, 5 contact messages, 12 tracking checks per hour, 10 sign-in attempts per 15 minutes
- Idempotent submissions: a client-generated submission id is unique in the database, so a double tap returns the first reference
- Server Actions get Next.js's built-in origin check against cross-site requests
- Security headers in `next.config.ts`
- Upload checks: type and size in code, plus bucket-level MIME and 3 MB limits

If spam gets through, add a provider-backed check such as Cloudflare Turnstile to the three public forms. It has an accessible, mostly invisible mode.

## Environments

Use three Supabase projects: development, staging, production. Each has its own keys and Auth redirect URLs. Run migrations with the Supabase CLI (`supabase db push`) and review RLS changes before every push. `supabase/seed.sql` is sample data for local development only and must never be run on production.

## Backups, retention and recovery

- Supabase paid plans include daily backups. Turn on point-in-time recovery if the budget allows.
- Export important tables (requests, quotes, payments) monthly as CSV from the Supabase dashboard and keep them somewhere safe.
- Decide retention periods (see OWNER_DECISIONS.md) and handle deletion requests from `profiles.deletion_requested_at`.
- Owner account recovery: keep a second owner account (for example a business email) in `user_roles`, and protect both with strong passwords. Supabase project access is separate and should use two-factor authentication.

## Deploy runbook (Vercel suggested, not chosen)

1. Create the production Supabase project and run the migration.
2. Set env vars on the host: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `RATE_LIMIT_SALT`.
3. In Supabase Auth: set Site URL to the production domain; add `https://your-domain/auth/confirm` to redirect URLs; update the email templates (README).
4. Commit the downloaded photos, deploy, then run through: send a request, track it, sign in as owner, send a quote, accept it as the customer.
5. Rollback: redeploy the previous build from the host's dashboard. Database migrations are forward-only, so write a new migration to undo a schema change rather than editing an applied one.
