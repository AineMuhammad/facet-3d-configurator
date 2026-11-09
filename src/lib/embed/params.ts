import { z } from "zod";

const flag = z.enum(["0", "1"]).transform((v) => v === "1");

/** Query parameters accepted by /embed/[slug]. Invalid values fall back to defaults. */
export const embedParamsSchema = z.object({
  ui: z.enum(["full", "minimal"]).catch("full"),
  cart: flag.catch(true),
  accent: z
    .string()
    .regex(/^#?[0-9a-fA-F]{6}$/)
    .transform((v) => `#${v.replace("#", "").toLowerCase()}`)
    .optional()
    .catch(undefined),
  c: z.string().max(2000).optional().catch(undefined),
});

export type EmbedParams = z.infer<typeof embedParamsSchema>;

export function parseEmbedParams(raw: Record<string, string | string[] | undefined>): EmbedParams {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return embedParamsSchema.parse({ ui: first(raw.ui), cart: first(raw.cart), accent: first(raw.accent), c: first(raw.c) });
}

/** Picks black or white text for a brand accent using WCAG relative luminance. */
export function readableForeground(hex: string) {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.179 ? "#111111" : "#ffffff";
}
