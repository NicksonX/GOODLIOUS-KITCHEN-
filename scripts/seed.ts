import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/lib/db/schema";
import { buildSeed } from "../src/lib/db/seed-data";
import { insertDatabase, wipeDatabase } from "../src/lib/db/seed-insert";
import { users } from "../src/lib/db/schema";
import { count } from "drizzle-orm";

// Next.js reads .env.local, so the scripts read it too.
config({ path: [".env.local", ".env"] });

/**
 * Fill the database with the demo data: demo accounts, orders in every status,
 * catering bookings with quotes, support tickets and two event chats.
 *
 * Idempotent: it wipes the tables in foreign-key order, then inserts, all in
 * one transaction. Safe to run again and again. Never run it in production
 * unless you really do want the demo data back.
 */

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");

  // Demo data is for local development and demos. Never let it land in a real
  // database by accident.
  // Anything that isn't this machine counts as real: hosted databases are often
  // reached by a raw IP address, which a list of provider names would miss.
  const onThisMachine = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);
  const hosted = !onThisMachine || process.env.NODE_ENV === "production";
  if (hosted && !process.argv.includes("--force")) {
    console.error("Refusing to put demo data into a hosted/production database.");
    console.error("If this really is a demo database, run: npm run db:seed -- --force");
    process.exit(1);
  }

  const local = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);
  // pg treats sslmode=require as verify-full; the Supabase pooler is self-signed.
  const poolUrl = (() => {
    try {
      const parsed = new URL(url);
      parsed.searchParams.delete("sslmode");
      return parsed.toString();
    } catch {
      return url;
    }
  })();
  const pool = new Pool({
    connectionString: poolUrl,
    max: 1,
    ssl: local ? undefined : { rejectUnauthorized: false },
  });
  const db = drizzle(pool, { schema });

  try {
    const seed = buildSeed();
    await db.transaction(async (tx) => {
      await wipeDatabase(tx);
      await insertDatabase(tx, seed);
    });
    const [row] = await db.select({ n: count() }).from(users);
    console.log(
      `Seeded ${row?.n ?? 0} users, ${seed.orders.length} orders, ${seed.bookings.length} bookings, ` +
        `${seed.tickets.length} tickets and ${seed.chats.length} chats.`,
    );
    console.log("Demo logins: ada@goodlicious.demo / owner@goodlicious.demo, password demo1234.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
