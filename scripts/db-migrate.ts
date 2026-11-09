import { requireDatabaseUrl } from "./lib/load-env";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "../src/lib/db/client";

async function main() {
  const { db, client } = createDb(requireDatabaseUrl());
  await migrate(db, { migrationsFolder: "drizzle" });
  await client.end();
  console.log("Migrations applied.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
