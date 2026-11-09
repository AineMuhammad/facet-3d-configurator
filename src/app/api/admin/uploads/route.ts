import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { detectContentType } from "@/lib/storage/asset-kind";
import { maxUploadBytes, saveLocalAsset } from "@/lib/storage";

/** POST multipart/form-data { file } → { url }. Local storage driver only. */
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (env().STORAGE_DRIVER !== "local") {
    return NextResponse.json({ error: "Uploads go directly to Vercel Blob in this deployment" }, { status: 400 });
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxUploadBytes() + 64 * 1024) {
    return NextResponse.json({ error: `File is larger than ${env().UPLOAD_MAX_MB} MB` }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Attach a file in the 'file' field" }, { status: 400 });
  if (file.size > maxUploadBytes()) {
    return NextResponse.json({ error: `File is larger than ${env().UPLOAD_MAX_MB} MB` }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectContentType(bytes);
  if (!contentType) {
    return NextResponse.json({ error: "Only binary glTF (.glb), PNG, JPEG and WebP files are supported" }, { status: 415 });
  }

  const { url } = await saveLocalAsset({ bytes, filename: file.name, contentType, userId: admin.id });
  return NextResponse.json({ url, contentType }, { status: 201 });
}
