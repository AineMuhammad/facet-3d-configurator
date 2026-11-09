import { z } from "zod";
import { calculatePrice, type PriceBreakdown } from "@/lib/config/price";
import type { ProductConfig } from "@/lib/config/schema";
import { describeSelection, type Selection, type SelectionSummaryRow } from "@/lib/config/selection";
import { encodeSelection } from "@/lib/config/url-state";
import { MESSAGE_SOURCE } from "./constants";

/**
 * postMessage protocol between a host page and the /embed iframe.
 * Every message carries `source` so both sides can ignore unrelated traffic
 * (browser extensions, other widgets) on the same window.
 */
export { MESSAGE_SOURCE, PROTOCOL_VERSION } from "./constants";

const requestId = z.string().min(1).max(64);
const selectionValue = z.union([z.string().max(64), z.boolean()]);

export const hostMessageSchema = z.discriminatedUnion("type", [
  z.object({
    source: z.literal(MESSAGE_SOURCE),
    type: z.literal("setOption"),
    optionId: z.string().max(64),
    value: selectionValue,
    requestId: requestId.optional(),
  }),
  z.object({
    source: z.literal(MESSAGE_SOURCE),
    type: z.literal("setConfiguration"),
    selection: z.record(z.string().max(64), selectionValue),
    requestId: requestId.optional(),
  }),
  z.object({ source: z.literal(MESSAGE_SOURCE), type: z.literal("getConfiguration"), requestId }),
  z.object({
    source: z.literal(MESSAGE_SOURCE),
    type: z.literal("setCameraPreset"),
    presetId: z.string().max(64),
    requestId: requestId.optional(),
  }),
  z.object({ source: z.literal(MESSAGE_SOURCE), type: z.literal("captureScreenshot"), requestId }),
]);

export type HostMessage = z.infer<typeof hostMessageSchema>;

export interface ConfigurationPayload {
  product: { slug: string; name: string };
  selection: Selection;
  summary: SelectionSummaryRow[];
  price: PriceBreakdown;
  /** Share code for the `c` URL parameter; also what a store should save on the order line. */
  code: string;
  shareUrl: string;
}

export type EmbedMessage =
  | { source: typeof MESSAGE_SOURCE; version: number; type: "ready"; configuration: ConfigurationPayload }
  | { source: typeof MESSAGE_SOURCE; version: number; type: "change"; configuration: ConfigurationPayload }
  | { source: typeof MESSAGE_SOURCE; version: number; type: "addToCart"; configuration: ConfigurationPayload }
  | {
      source: typeof MESSAGE_SOURCE;
      version: number;
      type: "response";
      requestId: string;
      ok: boolean;
      data?: unknown;
      error?: string;
    };

export function buildConfigurationPayload(
  config: ProductConfig,
  selection: Selection,
  shareBaseUrl: string,
): ConfigurationPayload {
  const code = encodeSelection(config, selection);
  const share = new URL(shareBaseUrl);
  share.searchParams.set("c", code);
  return {
    product: { slug: config.slug, name: config.name },
    selection,
    summary: describeSelection(config, selection),
    price: calculatePrice(config, selection),
    code,
    shareUrl: share.toString(),
  };
}

export function parseHostMessage(data: unknown): HostMessage | null {
  const result = hostMessageSchema.safeParse(data);
  return result.success ? result.data : null;
}

/** `allowed` is the EMBED_ALLOWED_ORIGINS list; "*" allows any origin. */
export function isOriginAllowed(origin: string, allowed: string[]) {
  return allowed.includes("*") || allowed.includes(origin);
}

export function parseAllowedOrigins(raw: string | undefined): string[] {
  const list = (raw ?? "*")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return list.length ? list : ["*"];
}
