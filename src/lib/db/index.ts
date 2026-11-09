import "server-only";
import { env } from "@/lib/env";
import { createDb, type Database } from "./client";

const globalForDb = globalThis as unknown as { facetDb?: Database };

/** One pool per process; reused across hot reloads in development. */
export function db(): Database {
  globalForDb.facetDb ??= createDb(env().DATABASE_URL).db;
  return globalForDb.facetDb;
}
