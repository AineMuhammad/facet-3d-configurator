import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/session";
import { ASSET_TYPES } from "@/lib/storage/asset-kind";
import { maxUploadBytes, recordAsset } from "@/lib/storage";

/**
 * Token exchange for direct browser → Vercel Blob uploads (STORAGE_DRIVER=blob).
 * Files never pass through the function, so Vercel's 4.5 MB request limit does not apply.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const admin = await getAdmin();
        if (!admin) throw new Error("Unauthorized");
        return {
          allowedContentTypes: Object.keys(ASSET_TYPES),
          maximumSizeInBytes: maxUploadBytes(),
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: admin.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const { userId } = JSON.parse(tokenPayload ?? "{}") as { userId?: string };
        if (!userId) return;
        await recordAsset({ key: blob.pathname, url: blob.url, filename: blob.pathname, contentType: blob.contentType, size: 0, userId });
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: message === "Unauthorized" ? 401 : 400 });
  }
}
