ALTER TABLE "orders" DROP CONSTRAINT "orders_payment_check";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_ref" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_check" CHECK ("orders"."payment" in ('transfer', 'cash', 'pos', 'bachs'));