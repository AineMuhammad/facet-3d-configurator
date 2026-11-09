/**
 * Adds or resets an admin account.
 *   npm run admin:create -- owner@store.com "a long password" "Owner Name"
 */
import { requireDatabaseUrl } from "./lib/load-env";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "../src/lib/auth/password";
import { createDb } from "../src/lib/db/client";
import { users } from "../src/lib/db/schema";

const args = z
  .tuple([z.string().email(), z.string().min(8, "Password must be 8+ characters"), z.string().min(1).optional()])
  .safeParse(process.argv.slice(2));

if (!args.success) {
  console.error('Usage: npm run admin:create -- <email> <password> ["Name"]');
  console.error(args.error.issues.map((i) => i.message).join("\n"));
  process.exit(1);
}

const [email, password, name = "Admin"] = args.data;

async function main() {
  const { db, client } = createDb(requireDatabaseUrl());
  await db
    .insert(users)
    .values({ email: email.toLowerCase(), name, passwordHash: await hashPassword(password) })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash: sql`excluded.password_hash`, name } });
  await client.end();
  console.log(`Admin ${email} is ready.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
