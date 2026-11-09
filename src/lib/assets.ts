import "server-only";

const MAX_ASSET_BYTES = 50 * 1024 * 1024;

/** Fetches a model or texture referenced by a product config, resolving root-relative URLs. */
export async function fetchAssetBytes(url: string, baseUrl: string): Promise<Uint8Array> {
  const absolute = new URL(url, baseUrl);
  if (absolute.protocol !== "https:" && absolute.origin !== new URL(baseUrl).origin) {
    throw new Error(`Refusing to fetch asset over ${absolute.protocol}`);
  }
  const response = await fetch(absolute, { cache: "force-cache" });
  if (!response.ok) throw new Error(`Asset ${absolute.pathname} returned ${response.status}`);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_ASSET_BYTES) throw new Error("Asset too large");
  return new Uint8Array(await response.arrayBuffer());
}
