import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { productConfigSchema, type ProductConfig } from "../../src/lib/config/schema";

export const DEMO_SLUGS = ["aurora-chair", "stride-sneaker", "halo-lamp"] as const;

export async function loadDemoProduct(slug: string): Promise<ProductConfig> {
  const raw = JSON.parse(await readFile(join(process.cwd(), "products", `${slug}.json`), "utf8"));
  return productConfigSchema.parse(raw);
}

/** A second, unpublished chair so the admin list shows both statuses. */
export async function draftProduct(): Promise<ProductConfig> {
  const chair = await loadDemoProduct("aurora-chair");
  return productConfigSchema.parse({
    ...chair,
    slug: "aurora-dining",
    name: "Aurora Dining Chair",
    tagline: "Coming soon: the Aurora shell at dining height.",
    basePrice: 54000,
    options: chair.options.filter((o) => o.id !== "pillow"),
    hotspots: [],
  });
}
