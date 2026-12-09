import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/lib/db/schema";
import { users } from "../src/lib/db/schema";

config({ path: [".env.local", ".env"] });

/**
 * Make an account the kitchen owner. Works before or after the first sign-in:
 *
 *   npm run db:owner -- owner@example.com
 *   npm run db:owner -- owner@example.com "Ibinabo"
 *
 * If the account doesn't exist yet it is created with no password. The owner
 * then signs in with Google using that same email and the accounts are linked.
 * Run it with no arguments to see the current owner(s).
 */

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");

  const local = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);
  const client = postgres(url, { prepare: false, ssl: local ? undefined : "require", max: 1 });
  const db = drizzle(client, { schema });

  try {
    const email = process.argv[2]?.trim().toLowerCase();

    if (!email) {
      const owners = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.role, "owner"));
      console.log(owners.length ? `Owner account(s): ${owners.map((o) => `${o.name} <${o.email}>`).join(", ")}` : "No owner account yet.");
      console.log("Usage: npm run db:owner -- owner@example.com \"Full name\"");
      return;
    }

    const name = process.argv[3]?.trim() || email.split("@")[0];
    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      await db.update(users).set({ role: "owner" }).where(eq(users.id, existing.id));
      console.log(`✓ ${email} is now the kitchen owner.`);
      return;
    }

    await db.insert(users).values({
      id: `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      name,
      email,
      phone: "",
      role: "owner",
      passwordHash: "",
    });
    console.log(`✓ Created the owner account for ${email}.`);
    console.log("  Sign in with Google using that email and it will link to this account.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
