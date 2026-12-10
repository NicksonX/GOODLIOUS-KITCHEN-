import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/lib/db/schema";
import { orders, users } from "../src/lib/db/schema";
import { insertDatabase, wipeDatabase } from "../src/lib/db/seed-insert";
import type { Database } from "../src/lib/db/types";

config({ path: [".env.local", ".env"] });

/**
 * Move the old JSON demo store (`.data/goodlicious-demo.json`) into Postgres,
 * so the orders, bookings, chats and outbox you already clicked through carry
 * over. Optional: `npm run db:seed` is enough for a fresh demo database.
 *
 *   npm run db:import                    # .data/goodlicious-demo.json
 *   npm run db:import -- ./some/file.json
 */

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
  const file = resolve(process.argv[2] ?? ".data/goodlicious-demo.json");
  const data = JSON.parse(readFileSync(file, "utf8")) as Database;
  if (!Array.isArray(data.users) || !Array.isArray(data.orders)) {
    throw new Error(`${file} doesn't look like a Goodlicious JSON store.`);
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
    await db.transaction(async (tx) => {
      await wipeDatabase(tx);
      await insertDatabase(tx, data);
    });
    const [{ n: userCount }] = await db.select({ n: count() }).from(users);
    const [{ n: orderCount }] = await db.select({ n: count() }).from(orders);
    console.log(`Imported ${file}: ${userCount} users, ${orderCount} orders, ${data.bookings.length} bookings, ${data.chats.length} chats.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
