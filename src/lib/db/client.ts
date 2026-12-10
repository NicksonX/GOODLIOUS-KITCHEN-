import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One Postgres connection pool for the whole server.
 *
 * In development Next.js reloads modules on every edit; keeping the pool on
 * `globalThis` stops each reload from opening another one.
 *
 * `prepare: false` is safe everywhere and required for pooled connections that
 * can move a query between backends: Supabase's transaction pooler (port 6543)
 * and PgBouncer. Plain Postgres simply skips server-side statement caching.
 */

function connectionString(): string {
  // DATABASE_URL is the documented name. The fallbacks let the Supabase ↔
  // Vercel integration work without copying strings by hand; Supabase sets
  // POSTGRES_PRISMA_URL to its pooled connection, which is the one to use on
  // serverless hosts.
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING;
  // A placeholder keeps `next build` working when the host injects variables
  // only at runtime. Nothing connects until the first query, and that query
  // fails loudly if the variable really is missing.
  return url || "postgres://localhost:5432/goodlicious";
}

const url = connectionString();
const local = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);
const sslInUrl = /[?&]sslmode=/.test(url);

const globalForDb = globalThis as unknown as {
  __goodliciousSql?: ReturnType<typeof postgres>;
};

export const sql =
  globalForDb.__goodliciousSql ??
  postgres(url, {
    prepare: false,
    // Hosted Postgres (Supabase, Neon, Railway) is TLS-only.
    ssl: local || sslInUrl ? undefined : "require",
    // Serverless instances are many and short-lived: keep each pool tiny and
    // let the transaction pooler multiplex. A long-running server can afford
    // more.
    max: process.env.VERCEL ? 3 : 5,
    idle_timeout: 20,
    connect_timeout: 15,
  });

if (process.env.NODE_ENV !== "production") globalForDb.__goodliciousSql = sql;

export const db = drizzle(sql, { schema });

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
