import { describe, expect, it } from "vitest";
import { defaultSelection } from "@/lib/config/selection";
import { buildShareUrl, decodeSelection, encodeSelection } from "@/lib/config/url-state";
import { loadProduct, minimalConfig } from "./fixtures";

describe("share URL encoding", () => {
  const config = minimalConfig();

  it("encodes a selection into a compact, readable code", () => {
    expect(encodeSelection(config, { fabric: "leather", color: "#abcdef", legs: "b", pillow: true })).toBe(
      "fabric.leather_color.*abcdef_legs.b_pillow.1",
    );
  });

  it("round-trips every shipped product's default and modified selections", () => {
    for (const slug of ["aurora-chair", "stride-sneaker", "halo-lamp"]) {
      const product = loadProduct(slug);
      const selection = defaultSelection(product);
      expect(decodeSelection(product, encodeSelection(product, selection))).toEqual(selection);
    }
    const chair = loadProduct("aurora-chair");
    const custom = { ...defaultSelection(chair), "fabric-color": "#123abc", base: "swivel", pillow: true };
    expect(decodeSelection(chair, encodeSelection(chair, custom))).toEqual(custom);
  });

  it("falls back to defaults for missing, malformed and unknown entries", () => {
    expect(decodeSelection(config, null)).toEqual(defaultSelection(config));
    expect(decodeSelection(config, "garbage_.x_legs._nope.1_color.*zzzzzz_legs.b")).toEqual({
      ...defaultSelection(config),
      legs: "b",
    });
  });

  it("rejects custom colours on options that do not allow them", () => {
    const chair = loadProduct("halo-lamp");
    const selection = decodeSelection(chair, "finish.*ff0000");
    expect(selection.finish).toBe("brass");
  });

  it("builds share URLs that survive URLSearchParams unescaped", () => {
    const url = buildShareUrl("https://shop.example/p/test-chair?ref=mail", config, {
      ...defaultSelection(config),
      color: "#abcdef",
    });
    expect(url).toBe("https://shop.example/p/test-chair?ref=mail&c=fabric.linen_color.*abcdef_legs.a_pillow.0");
    expect(decodeSelection(config, new URL(url).searchParams.get("c")).color).toBe("#abcdef");
  });
});
