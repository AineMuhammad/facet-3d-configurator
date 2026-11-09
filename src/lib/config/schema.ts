import { z } from "zod";
import { ENVIRONMENT_IDS } from "./environments";

/** Identifiers are URL-safe so they can be encoded in share links without escaping. */
export const idSchema = z
  .string()
  .regex(/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/, "Use 1–48 lowercase letters, numbers or dashes");

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/, "Use a lowercase 6-digit hex color such as #1a2b3c");

const unit = z.number().min(0).max(1);
const vec3 = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
const label = z.string().trim().min(1, "Required").max(60);

/** Prices are integers in the currency's minor unit (cents for USD) to avoid float drift. */
const money = z.number().int("Use whole minor units (e.g. cents)").min(-10_000_000).max(10_000_000);

export const assetUrlSchema = z
  .string()
  .max(2048)
  .refine((u) => /^\/(?!\/)/.test(u) || /^https:\/\/[^\s]+$/.test(u), "Use a root-relative path or an https URL");

export const materialSpecSchema = z
  .object({
    color: hexColorSchema.optional(),
    roughness: unit.optional(),
    metalness: unit.optional(),
    clearcoat: unit.optional(),
    clearcoatRoughness: unit.optional(),
    sheen: unit.optional(),
    sheenColor: hexColorSchema.optional(),
    sheenRoughness: unit.optional(),
    emissive: hexColorSchema.optional(),
    emissiveIntensity: z.number().min(0).max(50).optional(),
    opacity: unit.optional(),
    map: assetUrlSchema.optional(),
    normalMap: assetUrlSchema.optional(),
    normalScale: z.number().min(0).max(5).optional(),
    textureRepeat: z.number().positive().max(100).optional(),
  })
  .strict();

const choiceBase = {
  id: idSchema,
  label,
  price: money.default(0),
};

const optionBase = {
  id: idSchema,
  label,
  description: z.string().max(240).optional(),
};

export const materialOptionSchema = z.object({
  ...optionBase,
  type: z.literal("material"),
  partIds: z.array(idSchema).min(1, "Pick at least one part"),
  choices: z
    .array(z.object({ ...choiceBase, material: materialSpecSchema, swatch: hexColorSchema.optional() }))
    .min(1, "Add at least one choice"),
  defaultChoiceId: idSchema,
});

export const colorOptionSchema = z.object({
  ...optionBase,
  type: z.literal("color"),
  partIds: z.array(idSchema).min(1, "Pick at least one part"),
  choices: z.array(z.object({ ...choiceBase, color: hexColorSchema })).min(1, "Add at least one swatch"),
  defaultChoiceId: idSchema,
  allowCustom: z.boolean().default(false),
  customPrice: money.default(0),
});

export const swapOptionSchema = z.object({
  ...optionBase,
  type: z.literal("swap"),
  choices: z
    .array(z.object({ ...choiceBase, partIds: z.array(idSchema).min(1, "Pick the parts this choice shows") }))
    .min(2, "A swap needs at least two choices"),
  defaultChoiceId: idSchema,
});

export const toggleOptionSchema = z.object({
  ...optionBase,
  type: z.literal("toggle"),
  partIds: z.array(idSchema).min(1, "Pick at least one part"),
  price: money.default(0),
  default: z.boolean().default(false),
});

export const optionSchema = z.discriminatedUnion("type", [
  materialOptionSchema,
  colorOptionSchema,
  swapOptionSchema,
  toggleOptionSchema,
]);

export const partSchema = z.object({
  id: idSchema,
  label,
  meshes: z.array(z.string().min(1).max(200)).min(1, "Assign at least one mesh"),
});

export const cameraPresetSchema = z.object({
  id: idSchema,
  label,
  position: vec3,
  target: vec3,
});

export const hotspotSchema = z.object({
  id: idSchema,
  label,
  description: z.string().max(280).optional(),
  position: vec3,
  cameraPresetId: idSchema.optional(),
});

const productConfigObject = z.object({
  version: z.literal(1),
  slug: idSchema,
  name: z.string().trim().min(1, "Required").max(80),
  tagline: z.string().max(120).optional(),
  description: z.string().max(2000).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/, "Use an ISO 4217 code such as USD"),
  basePrice: money.min(0),
  model: z.object({
    url: assetUrlSchema,
    scale: z.number().positive().max(1000).default(1),
    position: vec3.default([0, 0, 0]),
  }),
  environment: z
    .object({
      preset: z.enum(ENVIRONMENT_IDS).default("studio"),
      background: z.boolean().default(false),
    })
    .default({ preset: "studio", background: false }),
  parts: z.array(partSchema).max(200),
  options: z.array(optionSchema).max(40),
  cameraPresets: z.array(cameraPresetSchema).min(1, "Add at least one camera preset").max(12),
  hotspots: z.array(hotspotSchema).max(20).default([]),
  ar: z
    .object({ enabled: z.boolean().default(true), placement: z.enum(["floor", "wall"]).default("floor") })
    .default({ enabled: true, placement: "floor" }),
});

type Issue = { path: (string | number)[]; message: string };

function duplicateIssues(ids: string[], path: (string | number)[], what: string): Issue[] {
  const seen = new Set<string>();
  const issues: Issue[] = [];
  ids.forEach((id, index) => {
    if (seen.has(id)) issues.push({ path: [...path, index, "id"], message: `Duplicate ${what} id "${id}"` });
    seen.add(id);
  });
  return issues;
}

/** Cross-reference checks that a plain object schema cannot express. */
export function referenceIssues(config: z.output<typeof productConfigObject>): Issue[] {
  const issues: Issue[] = [];
  const partIds = new Set(config.parts.map((p) => p.id));
  const presetIds = new Set(config.cameraPresets.map((p) => p.id));

  issues.push(...duplicateIssues(config.parts.map((p) => p.id), ["parts"], "part"));
  issues.push(...duplicateIssues(config.options.map((o) => o.id), ["options"], "option"));
  issues.push(...duplicateIssues(config.cameraPresets.map((p) => p.id), ["cameraPresets"], "camera preset"));
  issues.push(...duplicateIssues(config.hotspots.map((h) => h.id), ["hotspots"], "hotspot"));

  const checkParts = (ids: string[], path: (string | number)[]) => {
    ids.forEach((id, i) => {
      if (!partIds.has(id)) issues.push({ path: [...path, i], message: `Unknown part "${id}"` });
    });
  };

  config.options.forEach((option, oi) => {
    const base = ["options", oi];
    if (option.type === "toggle") {
      checkParts(option.partIds, [...base, "partIds"]);
      return;
    }
    if (option.type !== "swap") checkParts(option.partIds, [...base, "partIds"]);
    issues.push(...duplicateIssues(option.choices.map((c) => c.id), [...base, "choices"], "choice"));
    if (!option.choices.some((c) => c.id === option.defaultChoiceId)) {
      issues.push({ path: [...base, "defaultChoiceId"], message: "Default choice must be one of the choices" });
    }
    if (option.type === "swap") {
      option.choices.forEach((choice, ci) => checkParts(choice.partIds, [...base, "choices", ci, "partIds"]));
    }
  });

  config.hotspots.forEach((hotspot, hi) => {
    if (hotspot.cameraPresetId && !presetIds.has(hotspot.cameraPresetId)) {
      issues.push({ path: ["hotspots", hi, "cameraPresetId"], message: `Unknown camera preset "${hotspot.cameraPresetId}"` });
    }
  });

  return issues;
}

export const productConfigSchema = productConfigObject.superRefine((config, ctx) => {
  for (const issue of referenceIssues(config)) ctx.addIssue({ code: "custom", ...issue });
});

export type ProductConfig = z.output<typeof productConfigSchema>;
export type ProductConfigInput = z.input<typeof productConfigSchema>;
export type MaterialSpec = z.output<typeof materialSpecSchema>;
export type ProductOption = z.output<typeof optionSchema>;
export type MaterialOption = z.output<typeof materialOptionSchema>;
export type ColorOption = z.output<typeof colorOptionSchema>;
export type SwapOption = z.output<typeof swapOptionSchema>;
export type ToggleOption = z.output<typeof toggleOptionSchema>;
export type Part = z.output<typeof partSchema>;
export type CameraPreset = z.output<typeof cameraPresetSchema>;
export type Hotspot = z.output<typeof hotspotSchema>;

export type ConfigIssue = { path: string; message: string };

/** Flattens zod issues into "options.2.choices.0.label"-style paths for forms and API errors. */
export function formatIssues(error: z.ZodError): ConfigIssue[] {
  return error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
}

export function parseProductConfig(input: unknown) {
  const result = productConfigSchema.safeParse(input);
  return result.success
    ? ({ ok: true, config: result.data } as const)
    : ({ ok: false, issues: formatIssues(result.error) } as const);
}
