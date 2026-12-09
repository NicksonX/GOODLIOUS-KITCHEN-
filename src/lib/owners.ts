/**
 * Emails that are always the kitchen owner, whether or not an account exists yet.
 *
 * The first sign-in (Google, or email + password) with one of these addresses
 * creates or promotes the account to `owner`, so `/admin` unlocks automatically.
 * Add more with OWNER_EMAILS in the environment (comma-separated).
 */
const DEFAULT_OWNER_EMAILS = ["web3caleb@gmail.com", "calebjoshua5333@gmail.com"];

export function ownerEmails(): string[] {
  const extra = (process.env.OWNER_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set([...DEFAULT_OWNER_EMAILS, ...extra])];
}

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return ownerEmails().includes(email.trim().toLowerCase());
}
