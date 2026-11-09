import type { ProductConfig } from "./schema";
import { isCustomColor, normalizeSelection, type Selection } from "./selection";

/**
 * Compact, human-readable share codes such as
 *   upholstery.velvet_color.*c25b3a_base.swivel_pillow.1
 *
 * Ids only contain [a-z0-9-], so "." (option/value), "_" (pairs) and "*" (custom color)
 * never collide, and URLSearchParams leaves all three unescaped.
 */
export const SHARE_PARAM = "c";

function encodeValue(value: string | boolean) {
  if (typeof value === "boolean") return value ? "1" : "0";
  if (isCustomColor(value)) return `*${value.slice(1)}`;
  return value;
}

function decodeValue(raw: string, isToggle: boolean): string | boolean {
  if (isToggle) return raw === "1";
  if (raw.startsWith("*")) return `#${raw.slice(1)}`;
  return raw;
}

export function encodeSelection(config: ProductConfig, selection: Selection): string {
  return config.options
    .filter((o) => Object.hasOwn(selection, o.id))
    .map((o) => `${o.id}.${encodeValue(selection[o.id])}`)
    .join("_");
}

/** Never throws: malformed or unknown entries fall back to option defaults. */
export function decodeSelection(config: ProductConfig, code: string | null | undefined): Selection {
  const raw: Record<string, unknown> = {};
  if (code) {
    const toggles = new Set(config.options.filter((o) => o.type === "toggle").map((o) => o.id));
    for (const pair of code.slice(0, 2000).split("_")) {
      const dot = pair.indexOf(".");
      if (dot <= 0) continue;
      const optionId = pair.slice(0, dot);
      raw[optionId] = decodeValue(pair.slice(dot + 1), toggles.has(optionId));
    }
  }
  return normalizeSelection(config, raw);
}

export function buildShareUrl(pageUrl: string, config: ProductConfig, selection: Selection): string {
  const url = new URL(pageUrl);
  url.searchParams.set(SHARE_PARAM, encodeSelection(config, selection));
  return url.toString();
}
