import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters (run npm run setup)"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  STORAGE_DRIVER: z.enum(["local", "blob"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default(".data/uploads"),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  UPLOAD_MAX_MB: z.coerce.number().positive().max(500).default(25),
  EMBED_ALLOWED_ORIGINS: z.string().default("*"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated lazily so `next build` does not need every runtime secret. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${details}`);
  }
  if (parsed.data.STORAGE_DRIVER === "blob" && !parsed.data.BLOB_READ_WRITE_TOKEN) {
    throw new Error("STORAGE_DRIVER=blob requires BLOB_READ_WRITE_TOKEN");
  }
  cached = parsed.data;
  return cached;
}
