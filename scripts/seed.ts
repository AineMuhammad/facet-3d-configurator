/**
 * Idempotent demo data: an admin user, three published products and one draft.
 *   npm run db:seed
 */
import { requireDatabaseUrl } from "./lib/load-env";
import { sql } from "drizzle-orm";
import { createDb } from "../src/lib/db/client";
import { products, users } from "../src/lib/db/schema";
import { hashPassword } from "../src/lib/auth/password";
import { DEMO_SLUGS, draftProduct, loadDemoProduct } from "./lib/demo-products";

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) {
    console.error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ characters) in .env");
    process.exit(1);
  }

  const { db, client } = createDb(requireDatabaseUrl());

  await db
    .insert(users)
    .values({ email, name: "Store Admin", passwordHash: await hashPassword(password) })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash: sql`excluded.password_hash` } });

  const configs = [
    ...(await Promise.all(DEMO_SLUGS.map(loadDemoProduct))).map((config) => ({ config, status: "published" as const })),
    { config: await draftProduct(), status: "draft" as const },
  ];

  for (const { config, status } of configs) {
    await db
      .insert(products)
      .values({ slug: config.slug, name: config.name, status, config })
      .onConflictDoUpdate({
        target: products.slug,
        set: { name: config.name, status, config, updatedAt: new Date() },
      });
  }

  await client.end();
  console.log(`Seeded admin ${email} and ${configs.length} products.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
