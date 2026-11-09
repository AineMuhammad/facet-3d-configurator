"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdmin } from "@/lib/auth/session";
import { uniqueId } from "@/lib/config/ids";
import { assetUrlSchema, cameraPresetSchema, type ConfigIssue, parseProductConfig } from "@/lib/config/schema";
import {
  deleteProduct as deleteProductRow,
  getProductById,
  insertProduct,
  isSlugTaken,
  PRODUCTS_TAG,
  productTag,
  setProductStatus,
  updateProductConfig,
} from "@/lib/products";

export type ActionResult = { ok: true } | { ok: false; error: string; issues?: ConfigIssue[] };

const UNAUTHORIZED: ActionResult = { ok: false, error: "Your session expired. Sign in again." };
const idSchema = z.string().uuid();

function invalidate(...slugs: string[]) {
  updateTag(PRODUCTS_TAG);
  for (const slug of new Set(slugs)) updateTag(productTag(slug));
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  modelUrl: assetUrlSchema,
  cameraPreset: cameraPresetSchema.omit({ id: true, label: true }),
});

export async function createProduct(input: z.input<typeof createSchema>): Promise<ActionResult> {
  if (!(await getAdmin())) return UNAUTHORIZED;
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const { name, modelUrl, cameraPreset } = parsed.data;
  let slug = uniqueId(name, []);
  for (let i = 2; await isSlugTaken(slug); i++) slug = uniqueId(`${name} ${i}`, []);

  const config = parseProductConfig({
    version: 1,
    slug,
    name,
    currency: "USD",
    basePrice: 0,
    model: { url: modelUrl },
    parts: [],
    options: [],
    cameraPresets: [{ id: "default", label: "Default", ...cameraPreset }],
  });
  if (!config.ok) return { ok: false, error: "Could not create the product", issues: config.issues };

  const id = await insertProduct(config.config);
  redirect(`/admin/products/${id}`);
}

export async function saveProduct(id: string, input: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return UNAUTHORIZED;
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Unknown product" };
  const existing = await getProductById(id);
  if (!existing) return { ok: false, error: "This product no longer exists" };

  const parsed = parseProductConfig(input);
  if (!parsed.ok) return { ok: false, error: "Fix the highlighted problems before saving", issues: parsed.issues };
  if (await isSlugTaken(parsed.config.slug, id)) {
    return { ok: false, error: "That URL slug is already used", issues: [{ path: "slug", message: "Already in use" }] };
  }

  await updateProductConfig(id, parsed.config);
  invalidate(existing.slug, parsed.config.slug);
  return { ok: true };
}

export async function setStatus(id: string, status: "draft" | "published"): Promise<ActionResult> {
  if (!(await getAdmin())) return UNAUTHORIZED;
  if (!idSchema.safeParse(id).success || !["draft", "published"].includes(status)) return { ok: false, error: "Invalid request" };
  const existing = await getProductById(id);
  if (!existing) return { ok: false, error: "This product no longer exists" };
  await setProductStatus(id, status);
  invalidate(existing.slug);
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!(await getAdmin())) return UNAUTHORIZED;
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid request" };
  const existing = await getProductById(id);
  if (existing) {
    await deleteProductRow(id);
    invalidate(existing.slug);
  }
  redirect("/admin");
}
