import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One Postgres connection pool for the whole server.
 *
 * The pool is created on the first query, not at import. That keeps
 * `next build` working on hosts that only inject environment variables at
 * runtime, and it means a missing DATABASE_URL shows up as a clear error on
 * the first request instead of a confusing build failure.
 *
 * In development Next.js reloads modules on every edit; keeping the pool on
 * `globalThis` stops each reload from opening another one.
 *
 * `prepare: false` is safe everywhere and required for pooled connections that
 * can move a query between backends: Supabase's transaction pooler (port 6543)
 * and PgBouncer. Plain Postgres simply skips server-side statement caching.
 */

type RealDb = PostgresJsDatabase<typeof schema>;

export type Db = RealDb;
export type Tx = Parameters<Parameters<RealDb["transaction"]>[0]>[0];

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
  if (!url) {
    throw new Error(
      "No database connection string. Set DATABASE_URL in the host's environment variables (see .env.example). " +
        "If you installed the Supabase integration on Vercel, check that POSTGRES_PRISMA_URL or POSTGRES_URL is present.",
    );
  }
  return url;
}

function createSql() {
  const url = connectionString();
  const local = /(^|@)(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(url);
  const sslInUrl = /[?&]sslmode=/.test(url);
  return postgres(url, {
    prepare: false,
    // Hosted Postgres (Supabase, Neon, Railway) is TLS-only.
    ssl: local || sslInUrl ? undefined : "require",
    // Serverless instances are many and short-lived: keep each pool tiny
    // and let the transaction pooler multiplex. A long-running server can
    // afford more.
    max: process.env.VERCEL ? 3 : 5,
    idle_timeout: 20,
    connect_timeout: 15,
  });
}

const globalForDb = globalThis as unknown as {
  __goodliciousSql?: ReturnType<typeof postgres>;
  __goodliciousDb?: RealDb;
};

function instance(): RealDb {
  if (globalForDb.__goodliciousDb) return globalForDb.__goodliciousDb;
  const sql = globalForDb.__goodliciousSql ?? createSql();
  const created = drizzle(sql, { schema });
  globalForDb.__goodliciousSql = sql;
  globalForDb.__goodliciousDb = created;
  return created;
}

/**
 * `db` behaves exactly like the drizzle instance: it forwards every property
 * (select, insert, transaction, …) to the real client, creating it on first
 * use.
 */
export const db: RealDb = new Proxy({} as RealDb, {
  get(_target, property) {
    const real = instance();
    const value = Reflect.get(real as object, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
  set(_target, property, value) {
    return Reflect.set(instance() as object, property, value);
  },
  has(_target, property) {
    return property in (instance() as object);
  },
  ownKeys() {
    return Reflect.ownKeys(instance() as object);
  },
  getOwnPropertyDescriptor(_target, property) {
    return Reflect.getOwnPropertyDescriptor(instance() as object, property);
  },
});

/** Kept for callers that want the raw driver (scripts/tools). */
export function sqlClient() {
  instance();
  return globalForDb.__goodliciousSql!;
}
