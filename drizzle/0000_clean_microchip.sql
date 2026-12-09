CREATE TABLE "addresses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"label" text NOT NULL,
	"line" text NOT NULL,
	"landmark" text,
	"lat" double precision,
	"lng" double precision,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"user_id" text,
	"occasion" text NOT NULL,
	"date" date NOT NULL,
	"time" text NOT NULL,
	"guests" integer NOT NULL,
	"venue" jsonb NOT NULL,
	"package_id" text,
	"estimate" jsonb NOT NULL,
	"service_ids" text[] DEFAULT '{}'::text[] NOT NULL,
	"contact_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"contact_email" text,
	"notes" text,
	"status" text DEFAULT 'new' NOT NULL,
	"quote" jsonb,
	"internal_notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"timeline" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_ref_unique" UNIQUE("ref"),
	CONSTRAINT "bookings_status_check" CHECK ("bookings"."status" in ('new', 'reviewing', 'quoted', 'accepted', 'confirmed', 'completed', 'declined', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text NOT NULL,
	"chat_id" text NOT NULL,
	"from" text NOT NULL,
	"body" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"via" text,
	"card" jsonb,
	"relay" text,
	"audience" text,
	CONSTRAINT "chat_messages_chat_id_id_pk" PRIMARY KEY("chat_id","id"),
	CONSTRAINT "chat_messages_from_check" CHECK ("chat_messages"."from" in ('customer', 'owner', 'system')),
	CONSTRAINT "chat_messages_via_check" CHECK ("chat_messages"."via" in ('web', 'whatsapp')),
	CONSTRAINT "chat_messages_relay_check" CHECK ("chat_messages"."relay" in ('sent', 'failed', 'off')),
	CONSTRAINT "chat_messages_audience_check" CHECK ("chat_messages"."audience" in ('customer', 'owner'))
);
--> statement-breakpoint
CREATE TABLE "chats" (
	"id" text PRIMARY KEY NOT NULL,
	"booking_ref" text NOT NULL,
	"user_id" text,
	"customer_name" text NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"customer_read_at" timestamp with time zone,
	"owner_read_at" timestamp with time zone,
	CONSTRAINT "chats_booking_ref_unique" UNIQUE("booking_ref"),
	CONSTRAINT "chats_status_check" CHECK ("chats"."status" in ('requested', 'active', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "emails" (
	"id" text PRIMARY KEY NOT NULL,
	"to" text NOT NULL,
	"name" text,
	"template" text NOT NULL,
	"subject" text NOT NULL,
	"preheader" text DEFAULT '' NOT NULL,
	"html" text NOT NULL,
	"text" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"ref" text,
	"provider_id" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone,
	CONSTRAINT "emails_status_check" CHECK ("emails"."status" in ('queued', 'sent', 'failed', 'logged'))
);
--> statement-breakpoint
CREATE TABLE "menu_overrides" (
	"item_id" text PRIMARY KEY NOT NULL,
	"price_kobo" integer,
	"available" boolean
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"user_id" text,
	"contact_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"contact_email" text,
	"lines" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"fulfilment" text NOT NULL,
	"address" jsonb,
	"distance_km" real,
	"scheduled_for" timestamp with time zone,
	"note" text,
	"payment" text NOT NULL,
	"paid" boolean DEFAULT false NOT NULL,
	"subtotal_kobo" integer DEFAULT 0 NOT NULL,
	"delivery_kobo" integer DEFAULT 0 NOT NULL,
	"service_kobo" integer DEFAULT 0 NOT NULL,
	"total_kobo" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'placed' NOT NULL,
	"eta_mins" integer DEFAULT 0 NOT NULL,
	"timeline" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rating" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_ref_unique" UNIQUE("ref"),
	CONSTRAINT "orders_status_check" CHECK ("orders"."status" in ('placed', 'confirmed', 'preparing', 'on_the_way', 'ready', 'delivered', 'cancelled')),
	CONSTRAINT "orders_fulfilment_check" CHECK ("orders"."fulfilment" in ('delivery', 'pickup')),
	CONSTRAINT "orders_payment_check" CHECK ("orders"."payment" in ('transfer', 'cash', 'pos'))
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"accepting_orders" boolean DEFAULT true NOT NULL,
	"announcement" text DEFAULT '' NOT NULL,
	CONSTRAINT "settings_single_row_check" CHECK ("settings"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "ticket_messages" (
	"id" text NOT NULL,
	"ticket_id" text NOT NULL,
	"from" text NOT NULL,
	"body" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ticket_messages_ticket_id_id_pk" PRIMARY KEY("ticket_id","id"),
	CONSTRAINT "ticket_messages_from_check" CHECK ("ticket_messages"."from" in ('customer', 'agent', 'bot'))
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"topic" text NOT NULL,
	"subject" text NOT NULL,
	"order_ref" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tickets_ref_unique" UNIQUE("ref"),
	CONSTRAINT "tickets_status_check" CHECK ("tickets"."status" in ('open', 'waiting', 'resolved')),
	CONSTRAINT "tickets_topic_check" CHECK ("tickets"."topic" in ('order', 'payment', 'delivery', 'catering', 'account', 'other'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"role" text DEFAULT 'customer' NOT NULL,
	"password_hash" text DEFAULT '' NOT NULL,
	"google_sub" text,
	"avatar_url" text,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_google_sub_unique" UNIQUE("google_sub"),
	CONSTRAINT "users_role_check" CHECK ("users"."role" in ('customer', 'owner'))
);
--> statement-breakpoint
CREATE TABLE "whatsapp_links" (
	"wa_id" text PRIMARY KEY NOT NULL,
	"booking_ref" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "whatsapp_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"dir" text NOT NULL,
	"ok" boolean NOT NULL,
	"detail" text NOT NULL,
	CONSTRAINT "whatsapp_log_dir_check" CHECK ("whatsapp_log"."dir" in ('out', 'in'))
);
--> statement-breakpoint
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_booking_ref_bookings_ref_fk" FOREIGN KEY ("booking_ref") REFERENCES "public"."bookings"("ref") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticket_id_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "addresses_user_id_idx" ON "addresses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bookings_user_id_idx" ON "bookings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bookings_date_idx" ON "bookings" USING btree ("date");--> statement-breakpoint
CREATE INDEX "chat_messages_chat_at_idx" ON "chat_messages" USING btree ("chat_id","at");--> statement-breakpoint
CREATE INDEX "chats_status_idx" ON "chats" USING btree ("status");--> statement-breakpoint
CREATE INDEX "emails_created_at_idx" ON "emails" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "emails_template_idx" ON "emails" USING btree ("template");--> statement-breakpoint
CREATE INDEX "orders_user_id_idx" ON "orders" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "ticket_messages_ticket_at_idx" ON "ticket_messages" USING btree ("ticket_id","at");--> statement-breakpoint
CREATE INDEX "tickets_user_id_idx" ON "tickets" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tickets_status_idx" ON "tickets" USING btree ("status");--> statement-breakpoint
CREATE INDEX "whatsapp_log_at_idx" ON "whatsapp_log" USING btree ("at" DESC NULLS LAST);