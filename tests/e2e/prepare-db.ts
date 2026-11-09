/**
 * Resets the e2e database: drops everything, migrates and seeds.
 * Refuses to run unless the database name contains "test", so it can never wipe real data.
 */
import { execFileSync } from "node:child_process";
import { rm } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "";
const dbName = url ? new URL(url).pathname.slice(1) : "";
if (!/test/i.test(dbName)) {
  console.error(`Refusing to reset "${dbName || "(no DATABASE_URL)"}": e2e databases must contain "test" in their name.`);
  process.exit(1);
}

async function main() {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql.unsafe("DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS drizzle CASCADE; CREATE SCHEMA public;");
  await sql.end();
  await rm(process.env.STORAGE_LOCAL_DIR ?? ".data/e2e-uploads", { recursive: true, force: true });
  execFileSync("npx", ["tsx", "scripts/db-migrate.ts"], { stdio: "inherit" });
  execFileSync("npx", ["tsx", "scripts/seed.ts"], { stdio: "inherit" });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
