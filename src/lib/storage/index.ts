import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, normalize, resolve, sep } from "node:path";
import { db } from "@/lib/db";
import { assets } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { ASSET_TYPES, type AssetContentType, safeBaseName } from "./asset-kind";

export const LOCAL_ASSET_PREFIX = "/api/assets/";

// Uploads are runtime data, not source: tell Turbopack not to trace these paths into the deployment.
function localRoot() {
  return resolve(/*turbopackIgnore: true*/ process.cwd(), env().STORAGE_LOCAL_DIR);
}

/** Resolves a storage key inside the upload directory, rejecting path traversal. */
export function localPath(key: string) {
  const root = localRoot();
  const full = resolve(/*turbopackIgnore: true*/ root, normalize(key));
  if (!full.startsWith(root + sep)) throw new Error("Invalid asset key");
  return full;
}

export async function saveLocalAsset(options: {
  bytes: Uint8Array;
  filename: string;
  contentType: AssetContentType;
  userId: string;
}) {
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}-${safeBaseName(options.filename)}.${ASSET_TYPES[options.contentType].ext}`;
  const path = localPath(key);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, options.bytes);
  const url = `${LOCAL_ASSET_PREFIX}${key}`;
  await recordAsset({ key, url, filename: options.filename, contentType: options.contentType, size: options.bytes.byteLength, userId: options.userId });
  return { url };
}

export async function readLocalAsset(key: string) {
  return readFile(localPath(key));
}

export async function recordAsset(asset: { key: string; url: string; filename: string; contentType: string; size: number; userId: string }) {
  await db()
    .insert(assets)
    .values({ key: asset.key, url: asset.url, filename: asset.filename, contentType: asset.contentType, size: asset.size, uploadedBy: asset.userId })
    .onConflictDoNothing();
}

export function maxUploadBytes() {
  return env().UPLOAD_MAX_MB * 1024 * 1024;
}

export const contentTypeForKey = (key: string) =>
  (Object.entries(ASSET_TYPES).find(([, v]) => key.endsWith(`.${v.ext}`))?.[0] as AssetContentType | undefined) ??
  "application/octet-stream";

