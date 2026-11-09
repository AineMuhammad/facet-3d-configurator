import { config } from "dotenv";

/** Scripts read .env, then .env.local overrides, matching Next.js precedence. */
config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });

export function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
    process.exit(1);
  }
  return url;
}
