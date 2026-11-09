import { NextResponse } from "next/server";
import { contentTypeForKey, readLocalAsset } from "@/lib/storage";

/** Serves files saved by the local storage driver. Keys contain a UUID, so responses are immutable. */
export async function GET(_request: Request, ctx: RouteContext<"/api/assets/[...key]">) {
  const { key } = await ctx.params;
  const joined = key.join("/");
  try {
    const bytes = await readLocalAsset(joined);
    return new Response(bytes, {
      headers: {
        "Content-Type": contentTypeForKey(joined),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
