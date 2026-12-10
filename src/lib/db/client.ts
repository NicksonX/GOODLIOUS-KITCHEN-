import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * One Postgres pool for the whole server, on the standard `pg` driver.
 *
 * Why not postgres.js: on Vercel's Node runtime it produced opaque failures
 * ("e[a] is not a function") and could wait forever on a pooled connection that
 * had gone stale. `pg` is what Drizzle documents for serverless hosts, and the
 * pool options below bound every query.
 *
 * DATABASE_URL is the documented name. The fallbacks let the Supabase ↔ Vercel
 * integration work without copying strings by hand.
 */

function connectionString(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING;
  // A placeholder keeps `next build` working when the host injects variables
  // only at runtime. Nothing connects until the first query.
  return url || "postgres://localhost:5432/goodlicious";
}

const url = connectionString();
const local = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);

// `pg` treats sslmode=require as verify-full, but Supabase's pooler presents a
// self-signed certificate. Strip the parameter and configure TLS below.
const poolUrl = (() => {
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete("sslmode");
    return parsed.toString();
  } catch {
    return url;
  }
})();

const globalForDb = globalThis as unknown as { __goodliciousPool?: Pool };

function createPool(): Pool {
  return new Pool({
    connectionString: poolUrl,
    // Serverless instances are many and short-lived; the transaction pooler
    // multiplexes them anyway.
    max: process.env.VERCEL ? 3 : 5,
    idleTimeoutMillis: 20_000,
    // Never wait forever on a dead connection: fail the request instead.
    connectionTimeoutMillis: 15_000,
    statement_timeout: 15_000,
    query_timeout: 15_000,
    ssl: local ? undefined : { rejectUnauthorized: false },
  });
}

export const pool = globalForDb.__goodliciousPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__goodliciousPool = pool;

// A pool error (dropped idle connection) must not crash the process.
pool.on("error", (error) => console.error("Postgres pool error:", error.message));

export const db = drizzle(pool, { schema });

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
