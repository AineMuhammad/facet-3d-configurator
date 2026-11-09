import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function createDb(url: string) {
  // prepare: false keeps the client compatible with transaction-mode poolers such as Neon's.
  const client = postgres(url, { prepare: false, max: process.env.NODE_ENV === "production" ? 5 : 3 });
  return { db: drizzle(client, { schema }), client };
}

export type Database = ReturnType<typeof createDb>["db"];
