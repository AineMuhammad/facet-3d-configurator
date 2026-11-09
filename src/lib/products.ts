import "server-only";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { parseProductConfig, type ProductConfig } from "@/lib/config/schema";
import { db } from "@/lib/db";
import { products, type ProductRow } from "@/lib/db/schema";

export const PRODUCTS_TAG = "products";
export const productTag = (slug: string) => `product:${slug}`;

export interface ProductSummary {
  slug: string;
  name: string;
  tagline?: string;
  basePrice: number;
  currency: string;
  optionCount: number;
  /** Up to five colours from the first colour or material option, for listing previews. */
  swatches: string[];
}

function previewSwatches(config: ProductConfig): string[] {
  for (const option of config.options) {
    if (option.type === "color") return option.choices.slice(0, 5).map((c) => c.color);
    if (option.type === "material") {
      const colors = option.choices.map((c) => c.swatch ?? c.material.color).filter((c): c is string => Boolean(c));
      if (colors.length) return colors.slice(0, 5);
    }
  }
  return [];
}

/** Public, cached read. Admin writes call updateTag(productTag(slug)). */
export async function getPublishedProduct(slug: string): Promise<ProductConfig | null> {
  "use cache";
  cacheTag(PRODUCTS_TAG, productTag(slug));
  cacheLife("hours");
  const [row] = await db()
    .select({ config: products.config })
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.status, "published")))
    .limit(1);
  if (!row) return null;
  // Re-validate on read so a hand-edited row can never crash the viewer.
  const parsed = parseProductConfig(row.config);
  return parsed.ok ? parsed.config : null;
}

export async function listPublishedProducts(): Promise<ProductSummary[]> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  const rows = await db()
    .select({ config: products.config })
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(asc(products.createdAt));
  return rows.map(({ config }) => ({
    slug: config.slug,
    name: config.name,
    tagline: config.tagline,
    basePrice: config.basePrice,
    currency: config.currency,
    optionCount: config.options.length,
    swatches: previewSwatches(config),
  }));
}

// ─── Admin (uncached; callers must authorise first) ──────────────────────────

export async function listAllProducts(): Promise<ProductRow[]> {
  return db().select().from(products).orderBy(desc(products.updatedAt));
}

export async function getProductById(id: string): Promise<ProductRow | null> {
  const [row] = await db().select().from(products).where(eq(products.id, id)).limit(1);
  return row ?? null;
}

export async function isSlugTaken(slug: string, exceptId?: string) {
  const [row] = await db()
    .select({ id: products.id })
    .from(products)
    .where(exceptId ? and(eq(products.slug, slug), ne(products.id, exceptId)) : eq(products.slug, slug))
    .limit(1);
  return Boolean(row);
}

export async function insertProduct(config: ProductConfig) {
  const [row] = await db()
    .insert(products)
    .values({ slug: config.slug, name: config.name, status: "draft", config })
    .returning({ id: products.id });
  return row.id;
}

export async function updateProductConfig(id: string, config: ProductConfig) {
  await db()
    .update(products)
    .set({ slug: config.slug, name: config.name, config, updatedAt: new Date() })
    .where(eq(products.id, id));
}

export async function setProductStatus(id: string, status: "draft" | "published") {
  await db().update(products).set({ status, updatedAt: new Date() }).where(eq(products.id, id));
}

export async function deleteProduct(id: string) {
  await db().delete(products).where(eq(products.id, id));
}
