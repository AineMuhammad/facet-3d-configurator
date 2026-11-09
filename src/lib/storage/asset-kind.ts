export type AssetKind = "model" | "texture";

export const ASSET_TYPES = {
  "model/gltf-binary": { kind: "model", ext: "glb" },
  "image/png": { kind: "texture", ext: "png" },
  "image/jpeg": { kind: "texture", ext: "jpg" },
  "image/webp": { kind: "texture", ext: "webp" },
} as const;

export type AssetContentType = keyof typeof ASSET_TYPES;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b);

/**
 * Identifies uploads by their magic bytes rather than the client-supplied type or extension.
 * Only binary glTF 2.0, PNG, JPEG and WebP are accepted.
 */
export function detectContentType(bytes: Uint8Array): AssetContentType | null {
  if (startsWith(bytes, [0x67, 0x6c, 0x54, 0x46]) && bytes[4] === 2) return "model/gltf-binary"; // "glTF", v2
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

/** Lowercase, dash-separated, extension-free base name safe for storage keys. */
export function safeBaseName(filename: string) {
  const base = (filename.split(/[\\/]/).pop() ?? "").replace(/\.[^.]*$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return base.slice(0, 60) || "file";
}
