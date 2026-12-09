import { config } from "dotenv";
import { readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { resolve4 } from "node:dns/promises";

config({ path: [".env.local", ".env"] });

/**
 * Some home networks and phone hotspots refuse to resolve Supabase's pooler
 * CNAME (you get `getaddrinfo ENOTFOUND` or connection timeouts), while the IP
 * addresses themselves are reachable. This pins the local DATABASE_URL to a
 * working pooler IP so `npm run dev` stays up.
 *
 *   npm run db:pin-url
 *
 * It only edits .env.local, never the deployed environment: production keeps
 * the normal hostname. If Supabase rotates its IPs, run it again.
 */

function reachable(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port, timeout: 4000 });
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => resolve(false));
  });
}

async function main() {
  const file = ".env.local";
  const contents = readFileSync(file, "utf8");
  const line = contents.split("\n").find((l) => l.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL is not in .env.local");
  const raw = line.slice("DATABASE_URL=".length).trim();
  const url = new URL(raw);
  const host = url.hostname;
  const port = Number(url.port || 5432);

  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    console.log(`DATABASE_URL already pinned to ${host}.`);
    return;
  }

  const ips = await resolve4(host);
  let chosen: string | null = null;
  for (const ip of ips) {
    if (await reachable(ip, port)) {
      chosen = ip;
      break;
    }
  }
  if (!chosen) throw new Error(`None of ${ips.join(", ")} accepted a connection on port ${port}.`);

  url.hostname = chosen;
  const pinned = url.toString();
  writeFileSync(file, contents.replace(line, `DATABASE_URL=${pinned}`));
  console.log(`Pinned ${host} → ${chosen} in .env.local. Restart \`npm run dev\` to use it.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
