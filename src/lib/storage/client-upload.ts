"use client";

export type StorageDriver = "local" | "blob";

/** Uploads a model or texture with the configured driver and returns its public URL. */
export async function uploadAsset(file: File, driver: StorageDriver): Promise<string> {
  if (driver === "blob") {
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(`uploads/${file.name}`, file, { access: "public", handleUploadUrl: "/api/admin/uploads/blob" });
    return blob.url;
  }
  const body = new FormData();
  body.set("file", file);
  const response = await fetch("/api/admin/uploads", { method: "POST", body });
  const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !data.url) throw new Error(data.error ?? `Upload failed (${response.status})`);
  return data.url;
}
