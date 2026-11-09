/**
 * Creates .env from .env.example with a freshly generated AUTH_SECRET.
 * Never overwrites an existing .env.
 *   npm run setup
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env already exists; leaving it untouched.");
} else {
  const secret = randomBytes(33).toString("base64");
  const env = readFileSync(".env.example", "utf8").replace(/^AUTH_SECRET=.*$/m, `AUTH_SECRET=${secret}`);
  writeFileSync(".env", env, { mode: 0o600 });
  console.log("Created .env with a new AUTH_SECRET.");
}
