import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";

/**
 * Deployment check: does this environment have its settings, and can it reach
 * Postgres? No secrets are returned, only whether each variable is present.
 *
 *   https://<your-domain>/api/health
 */
export async function GET() {
  const configured = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    SESSION_SECRET: Boolean(process.env.SESSION_SECRET),
    SITE_URL: Boolean(process.env.SITE_URL),
    NEXT_PUBLIC_SITE_URL: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
    GOOGLE_SIGN_IN: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    BACHS_API_KEY: Boolean(process.env.BACHS_API_KEY),
    BACHS_WEBHOOK_SECRET: Boolean(process.env.BACHS_WEBHOOK_SECRET),
  };

  try {
    const started = Date.now();
    await db.execute(sql`select 1 as ok`);
    return NextResponse.json({
      ok: true,
      database: "connected",
      latencyMs: Date.now() - started,
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null,
      configured,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        database: "unreachable",
        error: error instanceof Error ? error.message : String(error),
        commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
        environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null,
        configured,
      },
      { status: 503 },
    );
  }
}
