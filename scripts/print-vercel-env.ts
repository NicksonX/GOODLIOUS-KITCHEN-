import { config } from "dotenv";
import { readFileSync, writeFileSync } from "node:fs";

config({ path: [".env.local"] });

/**
 * Print the environment block for the host (Vercel), ready to paste into
 * Project → Settings → Environment Variables.
 *
 *   npm run env:vercel -- https://your-deployment.vercel.app
 *   npm run env:vercel -- https://your-deployment.vercel.app --write
 *
 * It rewrites the local pinned IP back to the Supabase pooler hostname, so the
 * deployed app gets the real address rather than the workaround for this
 * machine. `--write` also saves the block to .env.vercel (git-ignored).
 */

const POOLER_HOST = "aws-0-ap-northeast-2.pooler.supabase.com";

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = readFileSync(".env.local", "utf8");
  for (const line of raw.split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) out[match[1]] = match[2].trim();
  }
  return out;
}

function main() {
  const domain = process.argv[2]?.replace(/\/$/, "");
  const write = process.argv.includes("--write");
  if (!domain || !/^https?:\/\//.test(domain)) {
    console.error("Usage: npm run env:vercel -- https://your-deployment.vercel.app [--write]");
    process.exit(1);
  }

  const local = readEnv();
  if (!local.DATABASE_URL) throw new Error("DATABASE_URL is missing from .env.local");

  const url = new URL(local.DATABASE_URL);
  if (/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) url.hostname = POOLER_HOST;

  const vars: Array<[string, string]> = [
    ["DATABASE_URL", url.toString()],
    ["SESSION_SECRET", local.SESSION_SECRET ?? ""],
    ["SITE_URL", domain],
    ["NEXT_PUBLIC_SITE_URL", domain],
    ["GOOGLE_CLIENT_ID", local.GOOGLE_CLIENT_ID ?? ""],
    ["GOOGLE_CLIENT_SECRET", local.GOOGLE_CLIENT_SECRET ?? ""],
    ["BACHS_API_KEY", local.BACHS_API_KEY ?? ""],
  ];
  if (local.BACHS_WEBHOOK_SECRET) vars.push(["BACHS_WEBHOOK_SECRET", local.BACHS_WEBHOOK_SECRET]);

  const missing = vars.filter(([, v]) => !v).map(([k]) => k);
  const block = vars.map(([k, v]) => `${k}=${v}`).join("\n");

  if (write) writeFileSync(".env.vercel", `${block}\n`, { mode: 0o600 });
  console.log(block);
  console.log("\n# Vercel: Project → Settings → Environment Variables → add each line");
  console.log("# for Production (and Preview). Then redeploy.");
  if (missing.length) console.log(`# Missing locally (add them later): ${missing.join(", ")}`);
  if (write) console.log("# Also saved to .env.vercel (git-ignored).");
}

main();
