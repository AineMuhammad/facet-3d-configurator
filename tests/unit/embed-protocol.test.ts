import { describe, expect, it } from "vitest";
import { buildSceneViewerUrl } from "@/lib/ar/links";
import { defaultSelection } from "@/lib/config/selection";
import {
  MESSAGE_SOURCE,
  buildConfigurationPayload,
  isOriginAllowed,
  parseAllowedOrigins,
  parseHostMessage,
} from "@/lib/embed/protocol";
import { minimalConfig } from "./fixtures";

describe("embed protocol", () => {
  it("accepts well-formed host messages and ignores everything else", () => {
    expect(parseHostMessage({ source: MESSAGE_SOURCE, type: "setOption", optionId: "legs", value: "b" })).toMatchObject({
      type: "setOption",
    });
    expect(parseHostMessage({ source: MESSAGE_SOURCE, type: "getConfiguration" })).toBeNull();
    expect(parseHostMessage({ source: "other-widget", type: "setOption", optionId: "a", value: "b" })).toBeNull();
    expect(parseHostMessage("hello")).toBeNull();
    expect(parseHostMessage({ source: MESSAGE_SOURCE, type: "setOption", optionId: "a", value: { $gt: 1 } })).toBeNull();
  });

  it("builds a configuration payload with price, summary and share link", () => {
    const config = minimalConfig();
    const payload = buildConfigurationPayload(config, { ...defaultSelection(config), legs: "b" }, "https://app.example/p/test-chair");
    expect(payload.price.total).toBe(12500);
    expect(payload.code).toBe("fabric.linen_color.sand_legs.b_pillow.0");
    expect(payload.shareUrl).toBe("https://app.example/p/test-chair?c=fabric.linen_color.sand_legs.b_pillow.0");
    expect(payload.summary).toContainEqual({ optionId: "legs", optionLabel: "Legs", valueLabel: "Steel" });
  });

  it("parses and checks allowed origins", () => {
    expect(parseAllowedOrigins(undefined)).toEqual(["*"]);
    expect(parseAllowedOrigins(" https://a.example/, https://b.example ")).toEqual(["https://a.example", "https://b.example"]);
    expect(isOriginAllowed("https://a.example", ["https://a.example"])).toBe(true);
    expect(isOriginAllowed("https://evil.example", ["https://a.example"])).toBe(false);
    expect(isOriginAllowed("https://any.example", ["*"])).toBe(true);
  });
});

describe("Scene Viewer link", () => {
  it("builds an Android intent with an encoded fallback", () => {
    const url = buildSceneViewerUrl({
      glbUrl: "https://app.example/api/ar/chair?c=a.b",
      title: "Chair & co",
      fallbackUrl: "https://app.example/p/chair",
      placement: "wall",
    });
    expect(url.startsWith("intent://arvr.google.com/scene-viewer/1.0?file=https%3A%2F%2Fapp.example%2Fapi%2Far%2Fchair%3Fc%3Da.b")).toBe(true);
    expect(url).toContain("title=Chair+%26+co");
    expect(url).toContain("enable_vertical_placement=true");
    expect(url).toContain("S.browser_fallback_url=https%3A%2F%2Fapp.example%2Fp%2Fchair;end;");
  });
});

describe("embed params", async () => {
  const { parseEmbedParams, readableForeground } = await import("@/lib/embed/params");

  it("parses valid params and falls back on invalid ones", () => {
    expect(parseEmbedParams({ ui: "minimal", cart: "0", accent: "FF5500", c: "a.b" })).toEqual({
      ui: "minimal",
      cart: false,
      accent: "#ff5500",
      c: "a.b",
    });
    expect(parseEmbedParams({ ui: "huge", cart: "maybe", accent: "red;}body{", c: undefined })).toEqual({
      ui: "full",
      cart: true,
      accent: undefined,
      c: undefined,
    });
  });

  it("chooses a readable foreground for an accent", () => {
    expect(readableForeground("#ffffff")).toBe("#111111");
    expect(readableForeground("#1f2937")).toBe("#ffffff");
    expect(readableForeground("#ffd400")).toBe("#111111");
  });
});
