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
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add the Postgres connection string to .env.local (see .env.example).",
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
    max: process.env.NODE_ENV === "production" ? 10 : 5,
    idle_timeout: 20,
    connect_timeout: 15,
  });
}

const globalForDb = globalThis as unknown as {
  __goodliciousSql?: ReturnType<typeof postgres>;
};

export const sqlClient = globalForDb.__goodliciousSql ?? createSql();
if (process.env.NODE_ENV !== "production") globalForDb.__goodliciousSql = sqlClient;

export const db = drizzle(sqlClient, { schema });

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
