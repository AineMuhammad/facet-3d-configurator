import { NextResponse } from "next/server";
import { decodeSelection, SHARE_PARAM } from "@/lib/config/url-state";
import { buildConfigurationPayload } from "@/lib/embed/protocol";
import { getPublishedProduct } from "@/lib/products";

/**
 * GET /api/products/:slug/quote?c=<code>
 * The authoritative price for a configuration. Stores should call this (or the same
 * functions) at checkout instead of trusting a price sent from the browser.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/products/[slug]/quote">) {
  const { slug } = await ctx.params;
  const product = await getPublishedProduct(slug);
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const url = new URL(request.url);
  const selection = decodeSelection(product, url.searchParams.get(SHARE_PARAM));
  const payload = buildConfigurationPayload(product, selection, new URL(`/p/${slug}`, url.origin).toString());
  return NextResponse.json(payload, { headers: { "Access-Control-Allow-Origin": "*" } });
}
