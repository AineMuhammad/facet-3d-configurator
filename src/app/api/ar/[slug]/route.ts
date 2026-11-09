import { NextResponse } from "next/server";
import { buildConfiguredGlb } from "@/lib/ar/configured-glb";
import { fetchAssetBytes } from "@/lib/assets";
import { resolveAppearance } from "@/lib/config/appearance";
import { decodeSelection, SHARE_PARAM } from "@/lib/config/url-state";
import { getPublishedProduct } from "@/lib/products";

/** GET /api/ar/:slug?c=<code> → a GLB of that exact configuration, for Android Scene Viewer. */
export async function GET(request: Request, ctx: RouteContext<"/api/ar/[slug]">) {
  const { slug } = await ctx.params;
  const product = await getPublishedProduct(slug);
  if (!product || !product.ar.enabled) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const selection = decodeSelection(product, new URL(request.url).searchParams.get(SHARE_PARAM));
  try {
    const fetchAsset = (url: string) => fetchAssetBytes(url, request.url);
    const glb = await buildConfiguredGlb(await fetchAsset(product.model.url), resolveAppearance(product, selection), fetchAsset);
    return new Response(glb as BodyInit, {
      headers: {
        "Content-Type": "model/gltf-binary",
        "Content-Disposition": `inline; filename="${slug}.glb"`,
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("AR export failed", error);
    return NextResponse.json({ error: "Could not build the AR model" }, { status: 502 });
  }
}
