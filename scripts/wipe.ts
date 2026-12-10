import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/lib/db/schema";
import { settings } from "../src/lib/db/schema";
import { wipeDatabase } from "../src/lib/db/seed-insert";

config({ path: [".env.local", ".env"] });

/**
 * Empty the database before launch (or after testing), keeping the tables and
 * the migrations. Leaves one `settings` row so the site still has its switches.
 *
 *   npm run db:wipe -- --yes
 *
 * Everything is deleted in one transaction: if anything fails, nothing is lost.
 */

async function main() {
  const target = (() => {
    try {
      const u = new URL(process.env.DATABASE_URL ?? "");
      return `${u.hostname}${u.port ? `:${u.port}` : ""}${u.pathname}`;
    } catch {
      return "the database in DATABASE_URL";
    }
  })();
  if (!process.argv.includes("--yes")) {
    console.error(`This permanently deletes every user, order, booking, ticket, chat and email in ${target}.`);
    console.error("If that is what you want, run: npm run db:wipe -- --yes");
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");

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
      await tx.insert(settings).values({ id: 1, acceptingOrders: true, announcement: "" });
    });
    console.log("✓ Database cleared. Settings row re-created (accepting orders: on).");
    console.log("Next: sign in with the owner's email, then create the owner account with `npm run db:owner -- <email>`.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
